<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, ref, useSlots, useTemplateRef } from "vue";
import { useSelectable } from "../config";
import {
  BUBBLE_STATUS_MAP,
  messageBubbleDefaults,
  type J3MessageBubbleEvents,
  type J3MessageBubbleProps,
  type J3MessageBubbleSlots,
  type J3MessageQuote,
} from "../metadata/messages";
import { linkAttrs, reactionLabel, senderColour } from "../primitives/messages";
import J3Button from "./J3Button.vue";
import J3Icon from "./J3Icon.vue";
import J3LoadingIndicator from "./J3LoadingIndicator.vue";
import J3Status from "./J3Status.vue";
import J3Tooltip from "./J3Tooltip.vue";

export type {
  J3MessageBubbleEvents,
  J3MessageBubbleProps,
  J3MessageBubbleSlots,
  J3MessageLink,
  J3MessagePosition,
  J3MessageQuote,
  J3MessageReaction,
  J3MessageState,
} from "../metadata/messages";

const props = withDefaults(defineProps<J3MessageBubbleProps>(), messageBubbleDefaults);
const emit = defineEmits<J3MessageBubbleEvents>();
defineSlots<J3MessageBubbleSlots>();
const slots = useSlots();
const selectable = useSelectable("content", () => props.selectable);
const instance = getCurrentInstance();

const zoomedSrc = ref<string | null>(null);
const closeBtn = useTemplateRef<HTMLButtonElement>("closeBtn");
let zoomReturnFocus: HTMLElement | null = null;

function onKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape" && zoomedSrc.value) {
    event.stopPropagation();
    closeZoom();
  }
}

function openZoom(src: string, event: MouseEvent): void {
  emit("zoom", src);
  // One viewer only (v1.38 chat-i6.js:80): open the built-in viewer only when no parent listens to zoom.
  if (!instance?.vnode.props?.onZoom) {
    zoomReturnFocus = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    zoomedSrc.value = src;
    if (typeof window !== "undefined") window.addEventListener("keydown", onKeydown);
    void nextTick(() => closeBtn.value?.focus());
  }
}

function closeZoom(): void {
  zoomedSrc.value = null;
  if (typeof window !== "undefined") window.removeEventListener("keydown", onKeydown);
  zoomReturnFocus?.focus();
  zoomReturnFocus = null;
}

onBeforeUnmount(() => {
  if (typeof window !== "undefined") window.removeEventListener("keydown", onKeydown);
});

const isDeleted = computed(() => props.state === "deleted");
const isGrouped = computed(() => props.position === "middle" || props.position === "last");
const pics = computed<readonly string[]>(() => {
  if (props.images?.length) return props.images;
  if (props.media?.length) return props.media;
  if (props.image) return [props.image];
  return [];
});
const shownPics = computed(() => pics.value.slice(0, 4));
const extraPics = computed(() => Math.max(0, pics.value.length - 4));

const hasMeta = computed(() => Boolean(props.time || props.state || props.group));
const hasActionsSlot = computed(() => Boolean(slots.actions));
const hasDefaultSlot = computed(() => Boolean(slots.default));
const hasMetaSlot = computed(() => Boolean(slots.meta));

const isSquare = computed(() => Boolean(pics.value.length || hasActionsSlot.value));
const isMediaOnly = computed(() => Boolean(pics.value.length && !props.text && !hasDefaultSlot.value));
const isTrailing = computed(() =>
  Boolean(
    hasMeta.value &&
      !hasMetaSlot.value &&
      !hasActionsSlot.value &&
      (props.text || hasDefaultSlot.value || props.translation || isDeleted.value),
  ),
);
const isOverlayMeta = computed(() => Boolean(pics.value.length && !isTrailing.value && !isDeleted.value));

const isOwnTickState = computed(
  () => Boolean(props.own && props.state && ["sending", "sent", "delivered", "read"].includes(props.state)),
);
const statusEntry = computed(() => (props.state ? BUBBLE_STATUS_MAP[props.state] ?? null : null));

const tickGlyph = computed(() => {
  if (props.state === "read" || props.state === "delivered") return "✓✓";
  if (props.state === "sent") return "✓";
  return "";
});
const tickLabel = computed(() => {
  if (props.state === "read") return "Read";
  if (props.state === "delivered") return "Delivered";
  if (props.state === "sent") return "Sent";
  return "";
});

const replyData = computed<J3MessageQuote | null>(() => {
  if (props.quote) return props.quote;
  if (props.reply) return { text: props.reply };
  return null;
});

const resolvedSenderColor = computed(() => props.senderColor || senderColour(props.sender));
const quoteInk = computed(() => senderColour(replyData.value?.sender || "You"));

const safeLink = computed(() => (props.link ? linkAttrs(props.link.url) : null));
const linkHost = computed(() => {
  if (!props.link) return "";
  return props.link.host || String(props.link.url || "").replace(/^https?:\/\//i, "").split(/[/?#]/)[0];
});
const linkAriaLabel = computed(() => {
  if (!props.link) return "";
  return [props.link.title, props.link.description, linkHost.value].filter(Boolean).join(" · ");
});

const deliveryAttr = computed<Record<string, string> | undefined>(() =>
  props.state ? { "data-delivery": props.state } : undefined,
);
const accessibleLabel = computed(() =>
  [props.sender, props.senderNote, props.time, isDeleted.value ? "deleted" : props.state]
    .filter(Boolean)
    .join(" · ") || undefined,
);
</script>

<template>
  <div
    v-if="system"
    class="j3-message-bubble j3-message-bubble--system"
    role="listitem"
    data-j3-cmp="J3MessageBubble"
    :data-j3-selectable="String(selectable)"
  >
    <span>{{ text }}</span>
  </div>
  <div
    v-else
    :class="[
      'j3-message-bubble',
      {
        'j3-message-bubble--own': own,
        'j3-message-bubble--grouped': isGrouped,
        'j3-message-bubble--tail': !isGrouped,
      },
      position ? `j3-message-bubble--${position}` : undefined,
    ]"
    role="listitem"
    :aria-label="accessibleLabel"
    data-j3-cmp="J3MessageBubble"
    :data-j3-selectable="String(selectable)"
  >
    <div class="j3-message-bubble-row">
      <div
        :class="[
          'j3-message-bubble-card',
          {
            'j3-message-bubble-card--square': isSquare,
            'j3-message-bubble-card--media': isMediaOnly,
            'j3-message-bubble-card--draft': state === 'draft',
            'j3-message-bubble-card--failed': state === 'failed',
            'j3-message-bubble-card--deleted': isDeleted,
          },
        ]"
        v-bind="deliveryAttr"
      >
        <span v-if="sender && !own && !isGrouped" class="j3-message-bubble-sender">
          <strong :style="{ color: resolvedSenderColor }">{{ sender }}</strong>
          <small v-if="senderNote">{{ senderNote }}</small>
        </span>

        <button
          v-if="replyData && !isDeleted"
          type="button"
          class="j3-message-bubble-quote"
          :style="{ '--_j3-quote-ink': quoteInk }"
          @click="emit('quote', replyData)"
        >
          <span class="j3-message-bubble-quote-text">
            <strong>{{ replyData.sender || "You" }}</strong>
            <span>{{ replyData.text }}</span>
          </span>
          <img v-if="replyData.image" :src="replyData.image" alt="" />
        </button>

        <div
          v-if="shownPics.length && !isDeleted"
          :class="['j3-message-bubble-media-grid', `j3-message-bubble-media-grid--n${shownPics.length}`]"
        >
          <button
            v-for="(src, index) in shownPics"
            :key="`${index}-${src}`"
            type="button"
            class="j3-message-bubble-media-cell"
            :aria-label="index === 3 && extraPics > 0 ? `Open ${extraPics + 1} more photos` : `Open photo ${index + 1}`"
            @click="openZoom(src, $event)"
          >
            <img :src="src" :alt="alt || ''" />
            <span v-if="index === 3 && extraPics > 0" class="j3-message-bubble-media-more">+{{ extraPics }}</span>
          </button>
        </div>

        <div v-if="file && !isDeleted" class="j3-message-bubble-file">
          <J3Icon name="file" :size="14" />
          <strong>{{ file }}</strong>
          <small v-if="size">{{ size }}</small>
        </div>

        <template v-if="link && !isDeleted">
          <J3Tooltip v-if="safeLink" :text="safeLink.href" class="j3-message-bubble-link-tip">
            <a
              :class="['j3-message-bubble-link-card', { 'j3-message-bubble-link-card--external': safeLink.external }]"
              :href="safeLink.href"
              :target="safeLink.target"
              :rel="safeLink.rel"
              :aria-label="linkAriaLabel"
            >
              <img v-if="link.image" :src="link.image" alt="" />
              <span>
                <strong>
                  {{ link.title }}<span v-if="safeLink.external" class="j3-message-bubble-link-out" aria-hidden="true">↗</span>
                </strong>
                <small v-if="link.description">{{ link.description }}</small>
                <small v-if="linkHost" class="j3-message-bubble-link-host">{{ linkHost }}</small>
              </span>
            </a>
          </J3Tooltip>
          <div
            v-else
            class="j3-message-bubble-link-card j3-message-bubble-link-card--plain"
            role="group"
            :aria-label="linkAriaLabel"
          >
            <img v-if="link.image" :src="link.image" alt="" />
            <span>
              <strong>{{ link.title }}</strong>
              <small v-if="link.description">{{ link.description }}</small>
              <small v-if="linkHost" class="j3-message-bubble-link-host">{{ linkHost }}</small>
            </span>
          </div>
        </template>

        <span v-if="isDeleted" class="j3-message-bubble-deleted">
          <span aria-hidden="true">⊘ </span>{{ own ? "You deleted this message" : "This message was deleted" }}<span
            v-if="isTrailing"
            class="j3-message-bubble-meta-spacer"
            aria-hidden="true"
          >
            <span v-if="group">{{ group }}</span>
            <em v-if="state === 'edited'" class="j3-message-bubble-edited">edited</em>
            <time v-if="time">{{ time }}</time>
            <span v-if="isOwnTickState && state === 'sending'" class="j3-message-bubble-sending-ghost">Sending</span>
            <span v-else-if="isOwnTickState && tickGlyph" :class="['j3-message-bubble-ticks', { 'j3-message-bubble-ticks--read': state === 'read' }]">{{ tickGlyph }}</span>
            <J3Status v-else-if="statusEntry" :state="statusEntry[0]" :label="statusEntry[1]" />
          </span>
        </span>
        <span
          v-else-if="text || hasDefaultSlot"
          class="j3-message-bubble-text"
          :lang="hasDefaultSlot ? undefined : lang"
        >
          <slot>{{ text }}</slot><span
            v-if="isTrailing && !translation"
            class="j3-message-bubble-meta-spacer"
            aria-hidden="true"
          >
            <span v-if="group">{{ group }}</span>
            <em v-if="state === 'edited'" class="j3-message-bubble-edited">edited</em>
            <time v-if="time">{{ time }}</time>
            <span v-if="isOwnTickState && state === 'sending'" class="j3-message-bubble-sending-ghost">Sending</span>
            <span v-else-if="isOwnTickState && tickGlyph" :class="['j3-message-bubble-ticks', { 'j3-message-bubble-ticks--read': state === 'read' }]">{{ tickGlyph }}</span>
            <J3Status v-else-if="statusEntry" :state="statusEntry[0]" :label="statusEntry[1]" />
          </span>
        </span>

        <span v-if="translation && !isDeleted" class="j3-message-bubble-translation">
          <span aria-hidden="true">↳ </span><span class="j3-message-bubble-sr">Translation </span>{{ translation }}<span
            v-if="isTrailing"
            class="j3-message-bubble-meta-spacer"
            aria-hidden="true"
          >
            <span v-if="group">{{ group }}</span>
            <em v-if="state === 'edited'" class="j3-message-bubble-edited">edited</em>
            <time v-if="time">{{ time }}</time>
            <span v-if="isOwnTickState && state === 'sending'" class="j3-message-bubble-sending-ghost">Sending</span>
            <span v-else-if="isOwnTickState && tickGlyph" :class="['j3-message-bubble-ticks', { 'j3-message-bubble-ticks--read': state === 'read' }]">{{ tickGlyph }}</span>
            <J3Status v-else-if="statusEntry" :state="statusEntry[0]" :label="statusEntry[1]" />
          </span>
        </span>

        <div v-if="hasActionsSlot" class="j3-message-bubble-actions">
          <slot name="actions" />
          <small v-if="!hasMetaSlot && hasMeta" class="j3-message-bubble-meta j3-message-bubble-meta--in-actions">
            <span v-if="group">{{ group }}</span>
            <em v-if="state === 'edited'" class="j3-message-bubble-edited">edited</em>
            <time v-if="time">{{ time }}</time>
            <J3LoadingIndicator v-if="isOwnTickState && state === 'sending'" size="sm" label="Sending" />
            <span
              v-else-if="isOwnTickState && tickGlyph"
              :class="['j3-message-bubble-ticks', { 'j3-message-bubble-ticks--read': state === 'read' }]"
              :aria-label="tickLabel"
            >{{ tickGlyph }}</span>
            <J3Status v-else-if="statusEntry" :state="statusEntry[0]" :label="statusEntry[1]" />
          </small>
        </div>

        <slot name="meta">
          <small
            v-if="hasMeta && !hasActionsSlot"
            :class="[
              'j3-message-bubble-meta',
              {
                'j3-message-bubble-meta--trailing': isTrailing,
                'j3-message-bubble-meta--overlay': isOverlayMeta,
              },
            ]"
          >
            <span v-if="group">{{ group }}</span>
            <em v-if="state === 'edited'" class="j3-message-bubble-edited">edited</em>
            <time v-if="time">{{ time }}</time>
            <J3LoadingIndicator v-if="isOwnTickState && state === 'sending'" size="sm" label="Sending" />
            <span
              v-else-if="isOwnTickState && tickGlyph"
              :class="['j3-message-bubble-ticks', { 'j3-message-bubble-ticks--read': state === 'read' }]"
              :aria-label="tickLabel"
            >{{ tickGlyph }}</span>
            <J3Status v-else-if="statusEntry" :state="statusEntry[0]" :label="statusEntry[1]" />
          </small>
        </slot>
      </div>

      <button
        v-if="forward && !isDeleted"
        type="button"
        class="j3-message-bubble-forward"
        aria-label="Forward"
        @click="emit('forward')"
      >
        <J3Icon name="forward" :size="14" />
      </button>
    </div>

    <div v-if="reactions?.length && !isDeleted" class="j3-message-bubble-reactions">
      <button
        v-for="(item, index) in reactions"
        :key="index"
        type="button"
        class="j3-message-bubble-reaction"
        @click="emit('react', item)"
      >
        {{ reactionLabel(item) }}
      </button>
    </div>

    <div v-if="state === 'failed'" class="j3-message-bubble-failed-row">
      <small v-if="error" class="j3-message-bubble-failed-reason" role="status">× {{ error }}</small>
      <J3Button variant="tertiary" @click="emit('retry')">Retry</J3Button>
    </div>

    <div
      v-if="zoomedSrc"
      class="j3-message-bubble-lightbox"
      role="dialog"
      aria-modal="true"
      :aria-label="alt || 'Image preview'"
      @click.self="closeZoom"
    >
      <div class="j3-message-bubble-lightbox-panel">
        <button
          ref="closeBtn"
          type="button"
          class="j3-message-bubble-lightbox-close"
          aria-label="Close preview"
          @click="closeZoom"
        >
          <J3Icon name="close" :size="14" />
        </button>
        <img class="j3-message-bubble-lightbox-img" :src="zoomedSrc" :alt="alt || ''" />
      </div>
    </div>
  </div>
</template>
