<script setup lang="ts">
import { computed, onUpdated, ref, useId, watch } from "vue";
import { useSelectable } from "../config";
import {
  disclosureDefaults,
  type J3DisclosureEvents,
  type J3DisclosureProps,
  type J3DisclosureSlots,
} from "../metadata/disclosure";

export type {
  J3DisclosureEvents,
  J3DisclosureProps,
  J3DisclosureSlots,
  J3DisclosureVariant,
} from "../metadata/disclosure";

defineOptions({ name: "J3Disclosure" });
const props = withDefaults(defineProps<J3DisclosureProps>(), disclosureDefaults);
const emit = defineEmits<J3DisclosureEvents>();
defineSlots<J3DisclosureSlots>();

const selectable = useSelectable("content", () => props.selectable);
const bodyId = useId();
const triggerEl = ref<HTMLButtonElement>();
const bodyEl = ref<HTMLElement>();
const isOpen = ref(Boolean(props.open));

watch(
  () => props.open,
  value => {
    isOpen.value = Boolean(value);
  },
);

let pendingRestoreBody: HTMLElement | undefined;

function activeInRoot(node: Node | undefined): Element | null {
  if (!node) return null;
  const root = node.getRootNode();
  if (root instanceof ShadowRoot || root instanceof Document) return root.activeElement;
  return node.ownerDocument?.activeElement ?? null;
}

watch(isOpen, (next, prev) => {
  if (!prev || next) {
    pendingRestoreBody = undefined;
    return;
  }
  const body = bodyEl.value;
  const active = activeInRoot(body);
  pendingRestoreBody = body && active && body.contains(active) ? body : undefined;
});

onUpdated(() => {
  if (!pendingRestoreBody) return;
  const body = pendingRestoreBody;
  pendingRestoreBody = undefined;
  if (isOpen.value) return;
  const trigger = triggerEl.value;
  if (!trigger || trigger.disabled) return;
  const doc = trigger.ownerDocument;
  const docBody = doc.body;
  const root = trigger.getRootNode();
  const active = root instanceof ShadowRoot || root instanceof Document ? root.activeElement : doc.activeElement;
  if (root instanceof ShadowRoot) {
    const docActive = doc.activeElement;
    if (docActive && docActive !== docBody && docActive !== root.host && !root.contains(docActive)) return;
  }
  const detached = active instanceof Node && !active.isConnected;
  const lost = !active || active === docBody || detached || body.contains(active);
  if (!lost) return;
  if (active === docBody && docBody?.hasAttribute("tabindex") && docBody.matches(":focus")) return;
  trigger.focus();
});

const items = computed(() => props.summaryItems ?? []);
const isSummary = computed(() => props.variant === "summary" || items.value.length > 0);
const summaryLine = computed(() => {
  const limit = Math.max(0, Math.floor(props.previewCount));
  const head = items.value.slice(0, limit).join(", ");
  const rest = Math.max(0, items.value.length - limit);
  return rest > 0 ? `${props.summaryPrefix}: ${head} and ${rest} more` : `${props.summaryPrefix}: ${head}`;
});

function toggle(): void {
  if (props.disabled) return;
  isOpen.value = !isOpen.value;
  emit("update:open", isOpen.value);
}
</script>

<template>
  <div
    :class="[
      'j3-disclosure',
      isSummary ? 'j3-disclosure--summary' : 'j3-disclosure--row',
      { 'j3-disclosure--open': isOpen, 'j3-disclosure--disabled': disabled },
    ]"
    data-j3-cmp="J3Disclosure"
    :data-j3-selectable="String(selectable)"
  >
    <button
      ref="triggerEl"
      type="button"
      :class="['j3-disclosure-trigger', { 'j3-disclosure-trigger--summary': isSummary }]"
      :aria-expanded="isOpen ? 'true' : 'false'"
      :aria-controls="isOpen ? bodyId : undefined"
      :disabled="disabled"
      @click="toggle"
    >
      <template v-if="isSummary">
        <span class="j3-disclosure-chevron" aria-hidden="true">›</span>
        <span class="j3-disclosure-title"><slot name="summary">{{ label ?? summaryLine }}</slot></span>
      </template>
      <template v-else>
        <span class="j3-disclosure-title"><slot name="summary">{{ label }}</slot></span>
        <span class="j3-disclosure-chevron" aria-hidden="true">›</span>
      </template>
    </button>
    <div
      v-if="isOpen"
      :id="bodyId"
      ref="bodyEl"
      :class="['j3-disclosure-body', { 'j3-disclosure-body--summary': isSummary }]"
    >
      <slot>
        <ul v-if="isSummary" class="j3-disclosure-list">
          <li v-for="(item, index) in items" :key="index">{{ item }}</li>
        </ul>
      </slot>
    </div>
  </div>
</template>
