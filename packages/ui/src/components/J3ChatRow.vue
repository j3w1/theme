<script setup lang="ts">
import { computed, h, provide, useId, useSlots } from "vue";
import { selectionKey, useSelectable } from "../config";
import {
  chatRowDefaults,
  type J3ChatRowEvents,
  type J3ChatRowProps,
  type J3ChatRowSlots,
} from "../metadata/chat-row";
import { matchRuns, resolveStatus } from "../metadata/display";
import { EXTERNAL_LINK_SUFFIX } from "../primitives/external-link";
import { CHAT_MEDIA_MAP, chatInitials, countText, senderColour, unreadText } from "../primitives/messages";
import { numberText } from "../primitives/number";
import { useRowActions } from "../primitives/row";
import { linkAttrs } from "../primitives/row-url";
import J3Button from "./J3Button.vue";
import J3Icon from "./J3Icon.vue";
import J3Status from "./J3Status.vue";
import J3Tooltip from "./J3Tooltip.vue";

export type {
  J3ChatRowDelivery,
  J3ChatRowEvents,
  J3ChatRowMedia,
  J3ChatRowProps,
  J3ChatRowSlots,
} from "../metadata/chat-row";

const props = withDefaults(defineProps<J3ChatRowProps>(), chatRowDefaults);
const emit = defineEmits<J3ChatRowEvents>();
defineSlots<J3ChatRowSlots>();
const slots = useSlots();
const rowId = useId();
const selectable = useSelectable("content", () => props.selectable);
provide(selectionKey, selectable);
const rowActions = useRowActions();

const moreIcon = () =>
  h(
    "svg",
    {
      viewBox: "0 0 16 16",
      width: "18",
      height: "18",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "1.35",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
      focusable: "false",
    },
    [
      h("circle", { cx: "3.5", cy: "8", r: "1.1" }),
      h("circle", { cx: "8", cy: "8", r: "1.1" }),
      h("circle", { cx: "12.5", cy: "8", r: "1.1" }),
    ],
  );

const displayName = computed(() => props.name || props.title || "");
const numericCount = computed(() => props.count || 0);
const isUnread = computed(() => Boolean(numericCount.value || props.unread));
const isSelected = computed(() => Boolean(props.selected || props.active));
const shownText = computed(() => props.preview || props.detail || props.meta || "");
const previewText = computed(() =>
  shownText.value ? `${props.sender ? `${props.sender}: ` : ""}${shownText.value}` : "",
);

const safeLink = computed(() => (props.href && !props.disabled ? linkAttrs(props.href) : null));
// Spoken with the name, because the row draws no arrow.
const newTabText = computed(() => (safeLink.value?.target ? EXTERNAL_LINK_SUFFIX : ""));
const hitTag = computed(() => (safeLink.value ? "a" : "button"));

const avatarInk = computed(() => (props.avatar ? undefined : senderColour(displayName.value)));
const initials = computed(() => chatInitials(displayName.value));

const nameRuns = computed(() => matchRuns(displayName.value, props.query));
const senderRuns = computed(() => matchRuns(props.sender ?? "", props.query));
const previewRuns = computed(() => matchRuns(shownText.value, props.query));

const mediaEntry = computed(() =>
  props.media && Object.hasOwn(CHAT_MEDIA_MAP, props.media)
    ? CHAT_MEDIA_MAP[props.media]
    : null,
);

const tickGlyph = computed(() => {
  if (props.delivery === "read" || props.delivery === "delivered") return "✓✓";
  if (props.delivery === "sent") return "✓";
  if (props.delivery === "sending") return "◌";
  return "";
});

const tickLabel = computed(() => {
  if (props.delivery === "read") return "Read";
  if (props.delivery === "delivered") return "Delivered";
  if (props.delivery === "sent") return "Sent";
  if (props.delivery === "sending") return "Sending";
  return "";
});

const archivedLabel = computed(() =>
  [
    displayName.value || "Archived",
    numericCount.value ? countText(numericCount.value, "chat", "chats") : null,
  ]
    .filter(Boolean)
    .join(" · "),
);

// What the row draws after its text, in words. A trailing slot replaces the value and the state.
const rowStatus = () =>
  [
    hasTrailingSlot() || props.value == null ? null : String(props.value),
    hasTrailingSlot() || !props.state ? null : resolveStatus({ state: props.state }).word,
    isUnread.value ? unreadText(numericCount.value) : null,
    props.time,
    props.muted ? "muted" : null,
    props.pinned ? "pinned" : null,
  ]
    .filter(Boolean)
    .join(" · ");

const rowLabel = () => {
  const preview = shownText.value || mediaEntry.value?.[1] || "";
  const content = props.typing ? "typing" : [props.sender, preview].filter(Boolean).join(": ");
  const delivery = props.own && !props.typing ? tickLabel.value : "";
  return [displayName.value, delivery, content, rowStatus()].filter(Boolean).join(" · ");
};
const hasSlottedName = () => Boolean(slots.default || slots.meta);

const hasActionsSlot = () => Boolean(slots.actions);
const hasLeadingSlot = () => Boolean(slots.leading);
const hasDefaultSlot = () => Boolean(slots.default);
const hasMetaSlot = () => Boolean(slots.meta);
const hasTrailingSlot = () => Boolean(slots.trailing);

const showMoreToggle = () => Boolean(rowActions.phone.value && hasActionsSlot());
const showActions = () => Boolean(hasActionsSlot() && (!rowActions.phone.value || rowActions.expanded.value));
const moreLabel = computed(() => `Actions for ${displayName.value || "row"}`);

function onHitClick(event: MouseEvent): void {
  if (props.disabled) {
    event.preventDefault();
    return;
  }
  emit("activate");
  emit("select");
}

function onTouchstart(event: TouchEvent): void {
  if (!props.disabled && hasActionsSlot()) rowActions.onTouchstart(event);
}

function onTouchend(event: TouchEvent): void {
  if (!props.disabled && hasActionsSlot()) rowActions.onTouchend(event);
}

function onTouchcancel(): void {
  if (hasActionsSlot()) rowActions.onTouchcancel();
}
</script>

<template>
  <div
    v-if="archived"
    :class="['j3-chat-row', 'j3-chat-row--archived', { 'j3-chat-row--disabled': disabled }]"
    data-j3-cmp="J3ChatRow"
    :data-j3-selectable="String(selectable)"
    :inert="disabled ? true : undefined"
    :aria-disabled="disabled ? 'true' : undefined"
  >
    <component
      :is="hitTag"
      :class="['j3-chat-row-hit', { 'j3-chat-row-hit--external': Boolean(safeLink?.target) }]"
      :href="safeLink?.href"
      :target="safeLink?.target"
      :rel="safeLink?.rel"
      :type="safeLink ? undefined : 'button'"
      :disabled="safeLink ? undefined : disabled"
      :aria-label="archivedLabel + newTabText"
      @click="onHitClick"
    >
      <span class="j3-chat-row-avatar j3-chat-row-avatar--archive">
        <J3Icon name="archive" :size="18" :selectable="selectable" />
      </span>
      <strong class="j3-chat-row-name">{{ displayName || "Archived" }}</strong>
      <small v-if="numericCount" class="j3-chat-row-archived-count">{{ numberText(numericCount) }}</small>
    </component>
  </div>
  <div
    v-else
    :class="[
      'j3-chat-row',
      {
        'j3-chat-row--unread': isUnread,
        'j3-chat-row--selected': isSelected,
        'j3-chat-row--disabled': disabled,
      },
    ]"
    data-j3-cmp="J3ChatRow"
    :data-j3-selectable="String(selectable)"
    :inert="disabled ? true : undefined"
    :aria-disabled="disabled ? 'true' : undefined"
    @touchstart="onTouchstart"
    @touchend="onTouchend"
    @touchcancel="onTouchcancel"
  >
    <component
      :is="hitTag"
      :class="['j3-chat-row-hit', { 'j3-chat-row-hit--external': Boolean(safeLink?.target) }]"
      :href="safeLink?.href"
      :target="safeLink?.target"
      :rel="safeLink?.rel"
      :type="safeLink ? undefined : 'button'"
      :disabled="safeLink ? undefined : disabled"
      :aria-current="isSelected ? 'true' : undefined"
      :aria-label="hasSlottedName() || !rowLabel() ? undefined : rowLabel() + newTabText"
      :aria-labelledby="hasSlottedName() ? [rowId + '-name', rowId + '-preview', rowId + '-status'].join(' ') : undefined"
      @click="onHitClick"
    >
      <slot v-if="hasLeadingSlot()" name="leading" />
      <span
        v-else
        class="j3-chat-row-avatar"
        :style="avatarInk ? { '--_j3-avatar-ink': avatarInk } : undefined"
      >
        <img v-if="avatar" :src="avatar" alt="" />
        <template v-else>{{ initials }}</template>
      </span>

      <span class="j3-chat-row-main">
        <span class="j3-chat-row-top">
          <strong :id="rowId + '-name'" class="j3-chat-row-name">
            <slot v-if="hasDefaultSlot()" />
            <template v-else>
              <template v-for="(run, index) in nameRuns" :key="index">
                <mark v-if="run.marked" class="j3-match">{{ run.text }}</mark>
                <template v-else>{{ run.text }}</template>
              </template>
            </template>
          </strong>
          <time v-if="time" class="j3-chat-row-time">{{ time }}</time>
        </span>

        <span class="j3-chat-row-bottom">
          <span :id="rowId + '-preview'" class="j3-chat-row-preview">
            <template v-if="typing">
              <span class="j3-chat-row-typing-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <em class="j3-chat-row-typing">typing</em>
            </template>
            <template v-else>
              <span
                v-if="own && tickGlyph"
                :class="['j3-chat-row-ticks', { 'j3-chat-row-ticks--read': delivery === 'read' }]"
                :aria-label="tickLabel"
              >{{ tickGlyph }}</span>
              <span v-if="sender" class="j3-chat-row-sender"><template v-for="(run, index) in senderRuns" :key="index"><mark v-if="run.marked" class="j3-match">{{ run.text }}</mark><template v-else>{{ run.text }}</template></template>{{ ": " }}</span>
              <span v-if="mediaEntry" class="j3-chat-row-media">
                <svg
                  v-if="mediaEntry[0] === 'image'"
                  width="13"
                  height="13"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.35"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M2.5 3.5h11v9h-11z" />
                  <path d="M2.5 10.5l3-3 2.5 2.5 2-2 3.5 3.5" />
                  <circle cx="10.5" cy="6" r="1" />
                </svg>
                <svg
                  v-else-if="mediaEntry[0] === 'voice'"
                  width="13"
                  height="13"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.35"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M8 2.5a1.75 1.75 0 0 1 1.75 1.75v3.5a1.75 1.75 0 0 1-3.5 0v-3.5A1.75 1.75 0 0 1 8 2.5z" />
                  <path d="M4.5 7.5a3.5 3.5 0 0 0 7 0M8 11v2.5M6 13.5h4" />
                </svg>
                <J3Icon v-else :name="mediaEntry[0]" :size="13" :selectable="selectable" />
                <template v-if="!shownText"> {{ mediaEntry[1] }}</template>
              </span>
              <span v-if="hasMetaSlot() || !previewText" class="j3-chat-row-text">
                <slot name="meta" />
              </span>
              <J3Tooltip v-else :text="previewText" class="j3-chat-row-text-tip">
                <span class="j3-chat-row-text">
                  <template v-for="(run, index) in previewRuns" :key="index">
                    <mark v-if="run.marked" class="j3-match">{{ run.text }}</mark>
                    <template v-else>{{ run.text }}</template>
                  </template>
                </span>
              </J3Tooltip>
            </template>
          </span>

          <slot v-if="hasTrailingSlot()" name="trailing" />
          <span v-else class="j3-chat-row-marks">
            <span v-if="value != null" class="j3-chat-row-value">{{ String(value) }}</span>
            <J3Status v-if="state" :state="state" :selectable="selectable" />
            <J3Tooltip v-if="muted" text="Muted" class="j3-chat-row-mark-tip">
              <span class="j3-chat-row-mark j3-chat-row-mark--muted" aria-hidden="true">
                <J3Icon name="muted" :size="14" :selectable="selectable" />
              </span>
            </J3Tooltip>
            <J3Tooltip v-if="pinned" text="Pinned" class="j3-chat-row-mark-tip">
              <span class="j3-chat-row-mark j3-chat-row-mark--pinned" aria-hidden="true">
                <J3Icon name="pin" :size="14" :selectable="selectable" />
              </span>
            </J3Tooltip>
            <span v-if="numericCount" class="j3-chat-row-count" aria-hidden="true">
              {{ numericCount > 99 ? "99+" : String(numericCount) }}
            </span>
            <span v-else-if="unread" class="j3-chat-row-count j3-chat-row-count--dot" aria-hidden="true" />
          </span>
        </span>
      </span>
      <span v-if="hasSlottedName()" :id="rowId + '-status'" hidden>{{ rowStatus() + newTabText }}</span>
    </component>

    <J3Button
      v-if="showMoreToggle()"
      class="j3-row-more"
      variant="tertiary"
      :aria-label="moreLabel"
      :aria-expanded="String(rowActions.expanded.value)"
      :disabled="disabled"
      @click="rowActions.toggle()"
    >
      <template #icon><component :is="moreIcon" /></template>
    </J3Button>

    <span
      v-if="showActions()"
      class="j3-chat-row-actions j3-row-actions"
      :inert="disabled ? true : undefined"
    >
      <slot name="actions" />
    </span>
  </div>
</template>
