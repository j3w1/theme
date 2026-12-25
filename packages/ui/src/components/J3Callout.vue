<script setup lang="ts">
import { computed, inject, provide } from "vue";
import { J3_CONFIG_KEY, resolveConfig, selectionKey, useJ3Config, useSelectable, type J3Selectable } from "../config";
import { calloutDefaults, type J3CalloutKind, type J3CalloutProps, type J3CalloutSlots } from "../metadata/docs-kit";
import J3Icon from "./J3Icon.vue";
import J3Prose from "./J3Prose.vue";

defineOptions({ name: "J3Callout" });

export type { J3CalloutKind, J3CalloutProps, J3CalloutSlots } from "../metadata/docs-kit";

const props = withDefaults(defineProps<J3CalloutProps>(), calloutDefaults);
defineSlots<J3CalloutSlots>();

const parentConfig = useJ3Config();
const parentSelection = inject(selectionKey, null);
const scopedSelection = computed<J3Selectable | undefined>(() => props.selectable ?? parentSelection?.value);
provide(selectionKey, scopedSelection);
provide(
  J3_CONFIG_KEY,
  computed(() =>
    props.selectable === undefined
      ? parentConfig.value
      : resolveConfig(parentConfig.value, { selectable: props.selectable }),
  ),
);
const resolvedSelectable = useSelectable("content", () => props.selectable);

const KIND_META: Record<J3CalloutKind, { tone: "note" | "tip" | "warning" | "danger"; icon: string; title: string }> = {
  note: { tone: "note", icon: "note", title: "Note" },
  tip: { tone: "tip", icon: "idea", title: "Tip" },
  warning: { tone: "warning", icon: "warning", title: "Warning" },
  danger: { tone: "danger", icon: "close", title: "Error" },
  error: { tone: "danger", icon: "close", title: "Error" },
};

const meta = computed(() => Object.hasOwn(KIND_META, props.kind) ? KIND_META[props.kind] : KIND_META.note);
const calloutAttrs = computed<Record<string, unknown>>(() => ({
  "data-j3-cmp": "J3Callout",
  "data-kind": meta.value.tone,
  "data-j3-selectable": String(resolvedSelectable.value),
}));
</script>

<template>
  <J3Prose
    as="div"
    :class="['j3-callout', `j3-callout--${meta.tone}`]"
    :selectable="resolvedSelectable"
    v-bind="calloutAttrs"
  >
    <strong class="j3-callout-title">
      <J3Icon :name="meta.icon" class="j3-callout-glyph" :selectable="scopedSelection" />
      <span>{{ title || meta.title }}</span>
    </strong>
    <slot>{{ text }}</slot>
  </J3Prose>
</template>
