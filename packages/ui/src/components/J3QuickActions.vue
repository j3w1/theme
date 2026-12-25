<script setup lang="ts">
import { computed, type VNode } from "vue";
import { useSelectable } from "../config";
import {
  DEFAULT_QUICK_ACTIONS,
  quickActionsDefaults,
  type J3QuickActionItem,
  type J3QuickActionsEvents,
  type J3QuickActionsProps,
} from "../metadata/balance-hero";
import { finIcon } from "../primitives/money";
import J3Button from "./J3Button.vue";

export type {
  J3QuickActionItem,
  J3QuickActionsEvents,
  J3QuickActionsProps,
  J3QuickActionTone,
} from "../metadata/balance-hero";

const props = withDefaults(defineProps<J3QuickActionsProps>(), quickActionsDefaults);
const emit = defineEmits<J3QuickActionsEvents>();
const selectable = useSelectable("chrome", () => props.selectable);

const actionItems = computed(() => props.items ?? DEFAULT_QUICK_ACTIONS);
const groupLabel = computed(() => props.label || "Quick actions");

function iconNode(item: J3QuickActionItem): VNode {
  return finIcon(item.icon || "transfer", 32, item.primary ? "in" : (item.tone || "neutral"));
}

function onSelect(item: J3QuickActionItem): void {
  if (props.disabled || item.disabled) return;
  emit("select", item);
}

const RenderNode = (p: { node: VNode }) => p.node;
</script>

<template>
  <div
    :class="['j3-quick-actions', { 'j3-quick-actions--sticky-mobile': stickyMobile }]"
    role="group"
    :aria-label="groupLabel"
    data-j3-cmp="J3QuickActions"
    :data-j3-selectable="String(selectable)"
  >
    <J3Button
      v-for="(item, index) in actionItems"
      :key="item.id || `${item.label}-${index}`"
      type="button"
      variant="tertiary"
      class="j3-quick-actions-btn"
      :disabled="disabled || Boolean(item.disabled)"
      :selectable="selectable"
      @click="onSelect(item)"
    >
      <RenderNode :node="iconNode(item)" />
      <span class="j3-quick-actions-label">{{ item.label }}</span>
    </J3Button>
  </div>
</template>
