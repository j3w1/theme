<script setup lang="ts">
import { computed, provide, useAttrs } from "vue";
import {
  DEFAULT_TIME_RANGE_OPTIONS,
  type J3TimeRangeEvents,
  type J3TimeRangeProps,
} from "../metadata/markets";
import type { J3SegmentedItem } from "../metadata/segmented";
import { optionValue, SEGMENTED_CMP_KEY, type J3ChoiceValue } from "../primitives/options";
import J3Segmented from "./J3Segmented.vue";

defineOptions({ name: "J3TimeRange", inheritAttrs: false });

export type { J3TimeRangeEvents, J3TimeRangeProps, J3TimeRangeSlots } from "../metadata/markets";

const props = withDefaults(defineProps<J3TimeRangeProps>(), {
  modelValue: undefined,
  options: undefined,
  label: "Time range",
  disabled: false,
  selectable: undefined,
});

const emit = defineEmits<J3TimeRangeEvents>();
provide(SEGMENTED_CMP_KEY, "J3TimeRange");
const attrs = useAttrs();

const resolvedOptions = computed<readonly J3SegmentedItem[]>(() => {
  const raw = props.options;
  if (raw === undefined) return DEFAULT_TIME_RANGE_OPTIONS;
  if (!Array.isArray(raw)) return DEFAULT_TIME_RANGE_OPTIONS;
  const out: J3SegmentedItem[] = [];
  const seen: J3ChoiceValue[] = [];
  for (let i = 0; i < raw.length; i++) {
    if (i in raw) {
      const item = raw[i];
      if (typeof item === "string" || typeof item === "number" || (typeof item === "object" && item !== null)) {
        const value = optionValue(item);
        if (!seen.includes(value)) {
          seen.push(value);
          out.push(item);
        }
      }
    }
  }
  return out;
});

function isSafeRootAttr(key: string): boolean {
  const lower = key.toLowerCase();
  switch (lower) {
    case "id":
    case "class":
    case "style":
    case "title":
    case "dir":
    case "lang":
    case "hidden":
    case "inert":
    case "part":
    case "slot":
    case "translate":
      return true;
    default:
      if (lower.startsWith("data-")) {
        return lower !== "data-j3-cmp" && lower !== "data-j3-selectable";
      }
      if (lower.startsWith("aria-")) return true;
      return /^on[A-Z]/.test(key) && key !== "onCustom" && !key.includes(":");
  }
}

// Read attrs via a render-time helper (never cached in computed) so dynamic root attributes forward
// cleanly while preventing undeclared attrs from clobbering internal J3Segmented props.
function getRootAttrs(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (!isSafeRootAttr(k)) continue;
    out[/^on[A-Z]/.test(k) ? k : k.toLowerCase()] = v;
  }
  out.class = out.class ? ["j3-time-range", out.class] : "j3-time-range";
  return out;
}

function onSelect(value: J3ChoiceValue): void {
  emit("update:modelValue", value);
  if (value === "Custom") emit("custom");
}
</script>

<template>
  <J3Segmented
    v-bind="getRootAttrs()"
    :model-value="props.modelValue"
    :items="resolvedOptions"
    :label="props.label"
    :disabled="props.disabled"
    :selectable="props.selectable"
    @update:model-value="onSelect"
  />
</template>
