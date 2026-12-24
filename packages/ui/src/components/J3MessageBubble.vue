<script setup lang="ts">
import { computed, getCurrentInstance, inject, nextTick, onBeforeUnmount, provide, ref, useSlots, useTemplateRef } from "vue";
import { selectionKey, useSelectable } from "../config";
import {
  BUBBLE_STATUS_MAP,
  messageBubbleDefaults,
  type J3MessageBubbleEvents,
  type J3MessageBubbleProps,
  type J3MessageBubbleSlots,
  type J3MessageQuote,
} from "../metadata/chat-messages";
import { EXTERNAL_LINK_SUFFIX, externalLinkArrow } from "../primitives/external-link";
import { returnFocus } from "../primitives/interaction";
import { MESSAGE_LIST_ITEM_KEY, createZoomListenerTracker, linkAttrs, reactionLabel, senderColour } from "../primitives/messages";
import J3Button from "./J3Button.vue";
import J3Icon from "./J3Icon.vue";
import J3LoadingIndicator from "./J3LoadingIndicator.vue";
import J3Status from "./J3Status.vue";
import J3Tooltip from "./J3Tooltip.vue";

export type {
  J3MessageBubbleEvents,
  J3MessageBubbleProps,
  J3MessageBubbleSlots,
  J3MessageBubbleState,
  J3MessageLink,
  J3MessagePosition,
  J3MessageQuote,
  J3MessageReaction,
} from "../metadata/chat-messages";

const props = withDefaults(defineProps<J3MessageBubbleProps>(), messageBubbleDefaults);
const emit = defineEmits<J3MessageBubbleEvents>();
defineSlots<J3MessageBubbleSlots>();
const slots = useSlots();
const selectable = useSelectable("content", () => props.selectable);
provide(selectionKey, selectable);
const insideListItem = inject(MESSAGE_LIST_ITEM_KEY, false);
const instance = getCurrentInstance();
const zoomTracker = createZoomListenerTracker();

const zoomedSrc = ref<string | null>(null);
const lightbox = useTemplateRef<HTMLDivElement>("lightbox");
const closeBtn = useTemplateRef<HTMLButtonElement>("closeBtn");
let zoomReturnFocus: HTMLElement | null = null;
let zoomKeyDoc: Document | null = null;
let zoomKeyWin: Window | null = null;
let lastHandledKeyEvent: Event | null = null;

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function focusableIn(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    el => !el.hasAttribute("hidden") && el.getAttribute("aria-hidden") !== "true" && !el.closest("[inert]"),
  );
}

function attachZoomListeners(target: HTMLElement | null): void {
  detachZoomListeners();
  const doc = target?.ownerDocument ?? (typeof document !== "undefined" ? document : null);
  const win = doc?.defaultView ?? (typeof window !== "undefined" ? window : null);
  zoomKeyDoc = doc;
  zoomKeyWin = win;
  // Capture phase on window and document intercepts Escape before ancestor useOverlay document bubble listeners (a4.8).
  win?.addEventListener("keydown", onKeydown, true);
  doc?.addEventListener("keydown", onKeydown, true);
}

function detachZoomListeners(): void {
  zoomKeyWin?.removeEventListener("keydown", onKeydown, true);
  zoomKeyDoc?.removeEventListener("keydown", onKeydown, true);
  zoomKeyWin = null;
  zoomKeyDoc = null;
}

function onKeydown(event: KeyboardEvent): void {
  if (!zoomedSrc.value || event === lastHandledKeyEvent) return;
  if (event.key === "Escape") {
    if (event.isComposing) return;
    lastHandledKeyEvent = event;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    closeZoom();
    return;
  }
  if (event.key === "Tab") {
    const modal = lightbox.value;
    if (!modal) return;
    lastHandledKeyEvent = event;
    event.preventDefault();
    event.stopPropagation();
    const nodes = focusableIn(modal);
    if (!nodes.length) {
      closeBtn.value?.focus();
      return;
    }
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const index = active ? nodes.indexOf(active) : -1;
    if (nodes.length === 1) {
      nodes[0].focus();
      return;
    }
    const next = event.shiftKey
      ? nodes[index <= 0 ? nodes.length - 1 : index - 1]
      : nodes[index === -1 || index >= nodes.length - 1 ? 0 : index + 1];
    next.focus();
  }
}

function openZoom(src: string, event: MouseEvent): void {
  const handled = zoomTracker.consume(instance?.vnode.props);
  // Keep zoom observable on both paths without double-firing a spent onZoomOnce (a12.1, a12.5).
  emit("zoom", src);
  if (handled) return;
  // One viewer only (v1.38 chat-i6.js:80): open the built-in viewer only when no parent listens to zoom.
  zoomReturnFocus = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
  zoomedSrc.value = src;
  attachZoomListeners(zoomReturnFocus);
  void nextTick(() => closeBtn.value?.focus());
}

function closeZoom(): void {
  zoomedSrc.value = null;
  detachZoomListeners();
  const target = zoomReturnFocus;
  zoomReturnFocus = null;
  returnFocus(target);
}

onBeforeUnmount(() => {
  detachZoomListeners();
});

const isDeleted = computed(() => props.state === "deleted");
const ExternalArrow = () => externalLinkArrow("j3-message-bubble-link-arrow");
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
// Evaluate slot presence during render (never cached in computed) so dynamically added/removed slots update reactively.
const hasActionsSlot = () => Boolean(slots.actions);
const hasDefaultSlot = () => Boolean(slots.default);
const hasMetaSlot = () => Boolean(slots.meta);

const isSquare = () => Boolean(pics.value.length || hasActionsSlot());
const isMediaOnly = () => Boolean(pics.value.length && !props.text && !hasDefaultSlot());
const isTrailing = () =>
  Boolean(
    hasMeta.value &&
      !hasMetaSlot() &&
      !hasActionsSlot() &&
      (props.text || hasDefaultSlot() || props.translation || isDeleted.value),
  );
const isOverlayMeta = () => Boolean(pics.value.length && !isTrailing() && !isDeleted.value);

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
    :role="insideListItem ? undefined : 'listitem'"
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
    :role="insideListItem ? 'group' : 'listitem'"
    :aria-label="accessibleLabel"
    data-j3-cmp="J3MessageBubble"
    :data-j3-selectable="String(selectable)"
  >
    <div class="j3-message-bubble-row">
      <div
        :class="[
          'j3-message-bubble-card',
          {
            'j3-message-bubble-card--square': isSquare(),
            'j3-message-bubble-card--media': isMediaOnly(),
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
            :aria-label="index === 3 && extraPics > 0 ? `Open photo 4 of ${pics.length} (+${extraPics} more)` : `Open photo ${index + 1}`"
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
              :aria-label="linkAriaLabel + (safeLink.external ? EXTERNAL_LINK_SUFFIX : '')"
            >
              <img v-if="link.image" :src="link.image" alt="" />
              <span>
                <strong>
                  {{ link.title }}<span v-if="safeLink.external" class="j3-message-bubble-link-out" aria-hidden="true"><ExternalArrow /></span>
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
            v-if="isTrailing()"
            class="j3-message-bubble-meta-spacer"
            aria-hidden="true"
          >
            <span v-if="group">{{ group }}</span>
            <em v-if="state === 'edited'" class="j3-message-bubble-edited">edited</em>
            <time v-if="time">{{ time }}</time>
            <span v-if="isOwnTickState && state === 'sending'" class="j3-message-bubble-sending-ghost">Sending</span>
            <span v-else-if="isOwnTickState && tickGlyph" :class="['j3-message-bubble-ticks', { 'j3-message-bubble-ticks--read': state === 'read' }]">{{ tickGlyph }}</span>
            <J3Status v-else-if="statusEntry" :state="statusEntry[0]" :label="statusEntry[1]" :selectable="selectable" />
          </span>
        </span>
        <span
          v-else-if="text || hasDefaultSlot()"
          class="j3-message-bubble-text"
          :lang="hasDefaultSlot() ? undefined : lang"
        >
          <slot>{{ text }}</slot><span
            v-if="isTrailing() && !translation"
            class="j3-message-bubble-meta-spacer"
            aria-hidden="true"
          >
            <span v-if="group">{{ group }}</span>
            <em v-if="state === 'edited'" class="j3-message-bubble-edited">edited</em>
            <time v-if="time">{{ time }}</time>
            <span v-if="isOwnTickState && state === 'sending'" class="j3-message-bubble-sending-ghost">Sending</span>
            <span v-else-if="isOwnTickState && tickGlyph" :class="['j3-message-bubble-ticks', { 'j3-message-bubble-ticks--read': state === 'read' }]">{{ tickGlyph }}</span>
            <J3Status v-else-if="statusEntry" :state="statusEntry[0]" :label="statusEntry[1]" :selectable="selectable" />
          </span>
        </span>

        <span v-if="translation && !isDeleted" class="j3-message-bubble-translation">
          <span aria-hidden="true">↳ </span><span class="j3-message-bubble-sr">Translation </span>{{ translation }}<span
            v-if="isTrailing()"
            class="j3-message-bubble-meta-spacer"
            aria-hidden="true"
          >
            <span v-if="group">{{ group }}</span>
            <em v-if="state === 'edited'" class="j3-message-bubble-edited">edited</em>
            <time v-if="time">{{ time }}</time>
            <span v-if="isOwnTickState && state === 'sending'" class="j3-message-bubble-sending-ghost">Sending</span>
            <span v-else-if="isOwnTickState && tickGlyph" :class="['j3-message-bubble-ticks', { 'j3-message-bubble-ticks--read': state === 'read' }]">{{ tickGlyph }}</span>
            <J3Status v-else-if="statusEntry" :state="statusEntry[0]" :label="statusEntry[1]" :selectable="selectable" />
          </span>
        </span>

        <div v-if="hasActionsSlot()" class="j3-message-bubble-actions">
          <slot name="actions" />
          <small v-if="!hasMetaSlot() && hasMeta" class="j3-message-bubble-meta j3-message-bubble-meta--in-actions">
            <span v-if="group">{{ group }}</span>
            <em v-if="state === 'edited'" class="j3-message-bubble-edited">edited</em>
            <time v-if="time">{{ time }}</time>
            <J3LoadingIndicator v-if="isOwnTickState && state === 'sending'" label="Sending" :selectable="selectable" />
            <span
              v-else-if="isOwnTickState && tickGlyph"
              :class="['j3-message-bubble-ticks', { 'j3-message-bubble-ticks--read': state === 'read' }]"
              :aria-label="tickLabel"
            >{{ tickGlyph }}</span>
            <J3Status v-else-if="statusEntry" :state="statusEntry[0]" :label="statusEntry[1]" :selectable="selectable" />
          </small>
        </div>

        <slot name="meta">
          <small
            v-if="hasMeta && !hasActionsSlot()"
            :class="[
              'j3-message-bubble-meta',
              {
                'j3-message-bubble-meta--trailing': isTrailing(),
                'j3-message-bubble-meta--overlay': isOverlayMeta(),
              },
            ]"
          >
            <span v-if="group">{{ group }}</span>
            <em v-if="state === 'edited'" class="j3-message-bubble-edited">edited</em>
            <time v-if="time">{{ time }}</time>
            <J3LoadingIndicator v-if="isOwnTickState && state === 'sending'" label="Sending" :selectable="selectable" />
            <span
              v-else-if="isOwnTickState && tickGlyph"
              :class="['j3-message-bubble-ticks', { 'j3-message-bubble-ticks--read': state === 'read' }]"
              :aria-label="tickLabel"
            >{{ tickGlyph }}</span>
            <J3Status v-else-if="statusEntry" :state="statusEntry[0]" :label="statusEntry[1]" :selectable="selectable" />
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
      ref="lightbox"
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
