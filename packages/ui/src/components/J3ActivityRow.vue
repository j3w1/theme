<script setup lang="ts">
import { computed, getCurrentInstance, useAttrs, useSlots } from "vue";
import { useJ3Config, useSelectable } from "../config";
import {
  rowDefaults,
  type J3ActivityRowEvents,
  type J3ActivityRowProps,
  type J3ActivityRowSlots,
} from "../metadata/lists";
import { textOf } from "../metadata/text";
import { useRowActions } from "../primitives/row";
import { linkAttrs } from "../primitives/url";
import J3Badge from "./J3Badge.vue";
import J3Button from "./J3Button.vue";
import J3Status from "./J3Status.vue";

export type { J3ActivityRowEvents, J3ActivityRowProps, J3ActivityRowSlots } from "../metadata/lists";

const props = withDefaults(defineProps<J3ActivityRowProps>(), rowDefaults);
const emit = defineEmits<J3ActivityRowEvents>();
defineSlots<J3ActivityRowSlots>();

const slots = useSlots();
const attrs = useAttrs();
const instance = getCurrentInstance();
const config = useJ3Config();
const selectable = useSelectable("content", () => props.selectable);
const rowActions = useRowActions();

const link = computed(() => (props.href ? linkAttrs(props.href) : null));
const actionable = computed(() => Boolean(props.interactive || link.value || instance?.vnode.props?.onActivate));
const hasActionsSlot = computed(() => Boolean(slots.actions));
const showMoreToggle = computed(() => rowActions.phone.value && hasActionsSlot.value);
const showActions = computed(() => hasActionsSlot.value && (!rowActions.phone.value || rowActions.expanded.value));

const actionLabel = computed(() => props.title || props.meta || "Open item");
const moreLabel = computed(() => `Actions for ${props.title || "row"}`);
const formattedValue = computed(() => {
  if (props.value === undefined || props.value === "") return undefined;
  return typeof props.value === "number" ? textOf(props.value, config.value.locale) : props.value;
});
const hasCount = computed(() => props.count != null && Number.isFinite(props.count) && props.count !== 0);

const forwardedAria = computed(() => {
  const out: Record<string, unknown> = {};
  if (attrs["aria-expanded"] !== undefined) out["aria-expanded"] = attrs["aria-expanded"];
  if (attrs["aria-controls"] !== undefined) out["aria-controls"] = attrs["aria-controls"];
  return out;
});

function onActionClick(event: MouseEvent): void {
  if (props.disabled) {
    event.preventDefault();
    return;
  }
  emit("activate", event);
  emit("select");
}
</script>

<template>
  <div
    :class="[
      'j3-data-row',
      'j3-activity-row',
      {
        'j3-activity-row--active': active,
        'j3-activity-row--unread': unread,
        'j3-row-has-action': actionable,
      },
    ]"
    data-j3-cmp="J3ActivityRow"
    :data-j3-selectable="String(selectable)"
    :inert="disabled ? true : undefined"
    :aria-disabled="disabled ? 'true' : undefined"
    @touchstart="hasActionsSlot ? rowActions.onTouchstart($event) : undefined"
    @touchend="hasActionsSlot ? rowActions.onTouchend($event) : undefined"
  >
    <slot name="leading">
      <J3Status v-if="state" :state="state" />
    </slot>
    <div class="j3-row-content">
      <slot><strong>{{ title }}</strong></slot>
      <slot name="meta"><small v-if="meta">{{ meta }}</small></slot>
      <span v-if="detail">{{ detail }}</span>
    </div>
    <slot name="trailing">
      <div class="j3-end">
        <template v-if="formattedValue !== undefined">{{ formattedValue }}</template>
        <small v-if="time">{{ time }}</small>
        <J3Badge v-if="hasCount" :label="count" />
      </div>
    </slot>
    <a
      v-if="actionable && link"
      :class="['j3-row-action', { 'j3-row-action--external': !disabled && link.external }]"
      :href="disabled ? undefined : link.href"
      :target="disabled ? undefined : link.target"
      :rel="disabled ? undefined : link.rel"
      :role="disabled ? 'link' : undefined"
      :aria-disabled="disabled ? 'true' : undefined"
      :aria-label="actionLabel"
      v-bind="forwardedAria"
      @click="onActionClick"
    />
    <button
      v-else-if="actionable"
      class="j3-row-action"
      type="button"
      :disabled="disabled"
      :aria-label="actionLabel"
      v-bind="forwardedAria"
      @click="onActionClick"
    />
    <J3Button
      v-if="showMoreToggle"
      class="j3-row-more"
      variant="tertiary"
      :aria-label="moreLabel"
      :aria-expanded="String(rowActions.expanded.value)"
      :disabled="disabled"
      @click="rowActions.toggle"
    >
      <template #icon>
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false">
          <path d="M3 8h.1M8 8h.1M13 8h.1" />
        </svg>
      </template>
    </J3Button>
    <div v-if="showActions" class="j3-row-actions">
      <slot name="actions" />
    </div>
  </div>
</template>
