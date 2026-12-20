<script setup lang="ts">
import { computed, nextTick, ref, useAttrs, watch } from "vue";
import { useSelectable } from "../config";
import { matches, matchRuns, type MatchRun } from "../metadata/display";
import {
  treeDefaults,
  type J3TreeEvents,
  type J3TreeItem,
  type J3TreeProps,
  type J3TreeSlots,
} from "../metadata/tree";
import { optionDisabled, optionText, optionValue, type J3ChoiceValue } from "../primitives/options";
import J3Icon from "./J3Icon.vue";

export type {
  J3TreeEvents,
  J3TreeItem,
  J3TreeOption,
  J3TreeProps,
  J3TreeSlots,
} from "../metadata/tree";

defineOptions({ name: "J3Tree", inheritAttrs: false });
const props = withDefaults(defineProps<J3TreeProps>(), treeDefaults);
const emit = defineEmits<J3TreeEvents>();
defineSlots<J3TreeSlots>();

const selectable = useSelectable("chrome", () => props.selectable);
const attrs = useAttrs();
const root = ref<HTMLElement>();

const open = ref<J3ChoiceValue[]>([...(props.expanded ?? [])]);
watch(
  () => props.expanded,
  value => {
    open.value = [...(value ?? [])];
  },
);

const rootAttrs = computed(() => {
  const { "aria-label": _ariaLabel, "aria-labelledby": _ariaLabelledby, ...rest } = attrs;
  void _ariaLabel;
  void _ariaLabelledby;
  return rest;
});
const treeAriaLabelledby = computed(() =>
  typeof attrs["aria-labelledby"] === "string" && attrs["aria-labelledby"] ? attrs["aria-labelledby"] : undefined,
);
const treeAriaLabel = computed(() =>
  props.label
  || (typeof attrs["aria-label"] === "string" && attrs["aria-label"] ? attrs["aria-label"] : undefined)
  || "Folders",
);

const childrenOf = (item: J3TreeItem): readonly J3TreeItem[] => {
  if (typeof item === "object" && item !== null && Array.isArray(item.children)) {
    return item.children;
  }
  return [];
};

interface TreeRow {
  item: J3TreeItem;
  key: J3ChoiceValue;
  label: string;
  level: number;
  parent: number;
  group: boolean;
  expanded: boolean;
  disabled: boolean;
  runs: MatchRun[];
  hasMatch: boolean;
}

const activeQuery = computed(() => (props.query?.trim() ? props.query : ""));

const rows = computed<TreeRow[]>(() => {
  const all: TreeRow[] = [];
  const query = activeQuery.value;
  const openSet = new Set(open.value);
  const keep = (item: J3TreeItem): boolean =>
    !query || matches(optionText(item), query, true) || childrenOf(item).some(keep);

  function visit(items: readonly J3TreeItem[], level: number, parent: number): void {
    for (const item of items) {
      if (!keep(item)) continue;
      const key = optionValue(item);
      const label = optionText(item);
      const kids = childrenOf(item);
      const group = kids.length > 0;
      const expanded = Boolean(query) || openSet.has(key);
      const runs = matchRuns(label, query || undefined);
      const hasMatch = Boolean(query) && runs.some(run => run.marked);
      const index = all.push({
        item,
        key,
        label,
        level,
        parent,
        group,
        expanded,
        disabled: optionDisabled(item),
        runs,
        hasMatch,
      }) - 1;
      if (expanded && group) visit(kids, level + 1, index);
    }
  }

  visit(props.items ?? [], 1, -1);
  return all;
});

const enabledRows = computed(() => rows.value.filter(row => !row.disabled));
const focusedKey = ref<J3ChoiceValue>();
const cursorKey = ref<J3ChoiceValue>();

const stopKey = computed<J3ChoiceValue | undefined>(() => {
  const enabled = enabledRows.value;
  if (!enabled.length) return undefined;
  if (focusedKey.value !== undefined && enabled.some(row => row.key === focusedKey.value)) return focusedKey.value;
  if (cursorKey.value !== undefined && enabled.some(row => row.key === cursorKey.value)) return cursorKey.value;
  return enabled[0].key;
});

function focusByKey(key: J3ChoiceValue): void {
  cursorKey.value = key;
  focusedKey.value = key;
  void nextTick(() => {
    const index = rows.value.findIndex(row => row.key === key && !row.disabled);
    if (index >= 0) {
      root.value?.querySelectorAll<HTMLElement>(':scope > [role="treeitem"]')[index]?.focus();
    }
  });
}

// Recover focus cleanly if the focused row disappears or becomes disabled after a collapse or update.
watch(
  () => enabledRows.value.map(row => row.key),
  keys => {
    const current = focusedKey.value;
    if (current === undefined) return;
    if (keys.includes(current)) return;
    focusedKey.value = undefined;
    void nextTick(() => {
      const container = root.value;
      if (!container) return;
      const { activeElement, body } = container.ownerDocument;
      const disabledHere =
        activeElement instanceof HTMLButtonElement && activeElement.disabled && container.contains(activeElement);
      if (activeElement && activeElement !== body && !disabledHere) return;
      if (!body || body.matches(":focus")) return;
      const fallback = stopKey.value;
      if (fallback !== undefined) focusByKey(fallback);
    });
  },
);

function toggle(key: J3ChoiceValue): void {
  open.value = open.value.includes(key) ? open.value.filter(entry => entry !== key) : [...open.value, key];
  emit("update:expanded", open.value);
}

function choose(row: TreeRow): void {
  emit("update:modelValue", row.key);
  emit("select", row.item);
}

function onRowFocus(row: TreeRow): void {
  if (row.disabled) return;
  focusedKey.value = row.key;
  cursorKey.value = row.key;
}

function onRowBlur(row: TreeRow): void {
  if (focusedKey.value === row.key) focusedKey.value = undefined;
}

function onRowClick(row: TreeRow): void {
  if (row.disabled) return;
  cursorKey.value = row.key;
  if (row.group) toggle(row.key);
  choose(row);
}

function findEnabledAncestor(rowIndex: number): TreeRow | undefined {
  let parent = rows.value[rowIndex]?.parent ?? -1;
  while (parent >= 0) {
    const candidate = rows.value[parent];
    if (candidate && !candidate.disabled) return candidate;
    parent = candidate?.parent ?? -1;
  }
  return undefined;
}

function findFirstEnabledDescendant(rowIndex: number, level: number): TreeRow | undefined {
  for (let i = rowIndex + 1; i < rows.value.length; i += 1) {
    const candidate = rows.value[i];
    if (candidate.level <= level) break;
    if (!candidate.disabled) return candidate;
  }
  return undefined;
}

function onRowKeydown(event: KeyboardEvent, row: TreeRow, index: number): void {
  if (row.disabled) return;

  if (event.key === "ArrowLeft") {
    event.preventDefault();
    event.stopPropagation();
    if (!activeQuery.value && row.group && row.expanded) {
      toggle(row.key);
    } else {
      const ancestor = findEnabledAncestor(index);
      if (ancestor) focusByKey(ancestor.key);
    }
    return;
  }

  if (event.key === "ArrowRight") {
    event.preventDefault();
    event.stopPropagation();
    if (row.group) {
      if (!row.expanded) {
        toggle(row.key);
      } else {
        const child = findFirstEnabledDescendant(index, row.level);
        if (child) focusByKey(child.key);
      }
    }
    return;
  }

  const enabled = enabledRows.value;
  if (!enabled.length) return;
  const pos = enabled.findIndex(entry => entry.key === row.key);
  if (pos < 0) return;

  let nextPos: number | null = null;
  if (event.key === "ArrowDown") nextPos = (pos + 1) % enabled.length;
  else if (event.key === "ArrowUp") nextPos = (pos - 1 + enabled.length) % enabled.length;
  else if (event.key === "Home") nextPos = 0;
  else if (event.key === "End") nextPos = enabled.length - 1;

  if (nextPos === null) return;
  event.preventDefault();
  event.stopPropagation();
  focusByKey(enabled[nextPos].key);
}
</script>

<template>
  <div
    ref="root"
    v-bind="rootAttrs"
    role="tree"
    :aria-label="treeAriaLabelledby ? undefined : treeAriaLabel"
    :aria-labelledby="treeAriaLabelledby"
    class="j3-tree"
    data-j3-cmp="J3Tree"
    :data-j3-selectable="String(selectable)"
  >
    <button
      v-for="(row, index) in rows"
      :key="row.key"
      type="button"
      role="treeitem"
      :aria-label="row.label"
      :disabled="row.disabled"
      :aria-level="row.level"
      :aria-selected="row.key === modelValue ? 'true' : 'false'"
      :aria-expanded="row.group ? (row.expanded ? 'true' : 'false') : undefined"
      :tabindex="!row.disabled && row.key === stopKey ? 0 : -1"
      :style="{ paddingLeft: `${(row.level - 1) * 14 + 8}px` }"
      :class="['j3-tree-option', { 'j3-tree-option--matched': row.hasMatch }]"
      @focus="onRowFocus(row)"
      @blur="onRowBlur(row)"
      @click="onRowClick(row)"
      @keydown="onRowKeydown($event, row, index)"
    >
      <i v-if="row.group" class="j3-tree-triangle" aria-hidden="true"></i>
      <J3Icon v-else name="file" :size="14" />
      <slot name="item" :item="row.item" :query="query">
        <span class="j3-tree-label">
          <template v-for="(run, runIndex) in row.runs" :key="runIndex">
            <mark v-if="run.marked" class="j3-tree-mark">{{ run.text }}</mark>
            <template v-else>{{ run.text }}</template>
          </template>
        </span>
      </slot>
    </button>
  </div>
</template>
