<script setup lang="ts">
import { computed, nextTick, onUpdated, ref, useAttrs, watch } from "vue";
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
  { deep: true },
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

interface IndexedNode {
  item: J3TreeItem;
  id: string;
  key: J3ChoiceValue;
  hasExplicitValue: boolean;
  selectKey: J3ChoiceValue;
  label: string;
  level: number;
  disabled: boolean;
  group: boolean;
  ancestorIds: readonly string[];
  children: readonly IndexedNode[];
}

interface TreeRow {
  item: J3TreeItem;
  id: string;
  key: J3ChoiceValue;
  hasExplicitValue: boolean;
  selectKey: J3ChoiceValue;
  label: string;
  level: number;
  parent: number;
  group: boolean;
  expanded: boolean;
  disabled: boolean;
  runs: MatchRun[];
  hasMatch: boolean;
  chain: readonly IndexedNode[];
}

const indexedTree = computed(() => {
  const keyCounts = new Map<J3ChoiceValue, number>();
  const explicitKeys = new Set<J3ChoiceValue>();
  const countKeys = (items: readonly J3TreeItem[]): void => {
    for (const item of items) {
      const key = optionValue(item);
      keyCounts.set(key, (keyCounts.get(key) ?? 0) + 1);
      if (typeof item === "object" && item !== null && "value" in item && item.value !== undefined) {
        explicitKeys.add(key);
      }
      const kids = childrenOf(item);
      if (kids.length) countKeys(kids);
    }
  };
  countKeys(props.items ?? []);

  const byId = new Map<string, IndexedNode>();

  const build = (
    items: readonly J3TreeItem[],
    level: number,
    parentId: string,
    ancestorKeys: readonly J3ChoiceValue[],
    ancestorIds: readonly string[],
  ): IndexedNode[] => {
    const siblingSeen = new Map<string, number>();
    const built: IndexedNode[] = [];
    for (const item of items) {
      const key = optionValue(item);
      const typed = `${typeof key}:${String(key)}`;
      const occ = siblingSeen.get(typed) ?? 0;
      siblingSeen.set(typed, occ + 1);
      const id = parentId ? `${parentId}\0${typed}#${occ}` : `${typed}#${occ}`;
      const label = optionText(item);
      const kids = childrenOf(item);
      const group = kids.length > 0;

      const hasExplicitValue =
        typeof item === "object" && item !== null && "value" in item && item.value !== undefined;
      let selectKey: J3ChoiceValue = hasExplicitValue
        ? key
        : (keyCounts.get(key) ?? 0) > 1
          ? id
          : key;
      if (!hasExplicitValue && explicitKeys.has(selectKey)) {
        let candidate = `\0${id}`;
        while (explicitKeys.has(candidate)) candidate = `\0${candidate}`;
        selectKey = candidate;
      }

      const node: IndexedNode = {
        item,
        id,
        key,
        hasExplicitValue,
        selectKey,
        label,
        level,
        disabled: optionDisabled(item),
        group,
        ancestorIds,
        children: group ? build(kids, level + 1, id, [...ancestorKeys, key], [id, ...ancestorIds]) : [],
      };
      byId.set(id, node);
      built.push(node);
    }
    return built;
  };

  return { roots: build(props.items ?? [], 1, "", [], []), byId, explicitKeys };
});

const activeQuery = computed(() => (props.query?.trim() ? props.query : ""));

const rows = computed<TreeRow[]>(() => {
  const all: TreeRow[] = [];
  const query = activeQuery.value;
  const openSet = new Set(open.value);
  const keep = (node: IndexedNode): boolean =>
    !query || matches(node.label, query, true) || node.children.some(keep);
  const isNodeOpen = (node: IndexedNode): boolean => {
    const ownId = !node.hasExplicitValue && !indexedTree.value.explicitKeys.has(node.id);
    const ownFlatKey = node.hasExplicitValue || !indexedTree.value.explicitKeys.has(node.key);
    return openSet.has(node.selectKey)
      || (ownId && openSet.has(node.id))
      || (ownFlatKey && openSet.has(node.key));
  };

  function visit(nodes: readonly IndexedNode[], parent: number, visualLevel: number): void {
    for (const node of nodes) {
      const chain: IndexedNode[] = [node];
      let target = node;
      if (props.compactFolders && !target.disabled) {
        while (
          target.group
          && target.children.length === 1
          && target.children[0]!.group
          && !target.children[0]!.disabled
        ) {
          target = target.children[0]!;
          chain.push(target);
        }
      }
      const label = chain.length > 1 ? chain.map(entry => entry.label).join("/") : target.label;
      const chainMatched = Boolean(query) && matches(label, query, true);
      if (query && !chainMatched && !target.children.some(keep)) continue;
      const expanded = Boolean(query) || chain.some(isNodeOpen);
      const runs = matchRuns(label, query || undefined);
      const hasMatch = Boolean(query) && runs.some(run => run.marked);
      const index = all.push({
        item: target.item,
        id: target.id,
        key: target.key,
        hasExplicitValue: target.hasExplicitValue,
        selectKey: target.selectKey,
        label,
        level: visualLevel,
        parent,
        group: target.group,
        expanded,
        disabled: target.disabled,
        runs,
        hasMatch,
        chain,
      }) - 1;
      if (expanded && target.group) visit(target.children, index, visualLevel + 1);
    }
  }

  visit(indexedTree.value.roots, -1, 1);
  return all;
});

const rowEls = new Map<string, HTMLButtonElement>();
function setRowRef(id: string, el: unknown): void {
  if (el instanceof HTMLButtonElement) rowEls.set(id, el);
  else rowEls.delete(id);
}

const enabledRows = computed(() => rows.value.filter(row => !row.disabled));
const focusedId = ref<string>();
const cursorId = ref<string>();
const lastSelectedId = ref<string>();
let focusedAncestors: readonly string[] = [];
let cursorAncestors: readonly string[] = [];
let pendingFocusId: string | undefined;

const selectedId = computed<string | undefined>(() => {
  const model = props.modelValue;
  if (model === undefined) return undefined;
  if (indexedTree.value.explicitKeys.has(model)) {
    if (lastSelectedId.value !== undefined) {
      const rememberedExplicit = rows.value.find(
        row => row.id === lastSelectedId.value && row.hasExplicitValue && row.key === model,
      );
      if (rememberedExplicit) return rememberedExplicit.id;
    }
    return rows.value.find(row => row.hasExplicitValue && row.key === model)?.id;
  }
  const exact = rows.value.find(row => row.selectKey === model);
  if (exact) return exact.id;
  const byId = rows.value.find(row => !row.hasExplicitValue && row.id === model);
  if (byId) return byId.id;
  if (lastSelectedId.value !== undefined) {
    const remembered = rows.value.find(
      row => row.id === lastSelectedId.value && !row.hasExplicitValue && row.key === model,
    );
    if (remembered) return remembered.id;
  }
  return rows.value.find(row => !row.hasExplicitValue && row.key === model)?.id;
});

const stopId = computed<string | undefined>(() => {
  const enabled = enabledRows.value;
  if (!enabled.length) return undefined;
  if (focusedId.value !== undefined && enabled.some(row => row.id === focusedId.value)) return focusedId.value;
  if (cursorId.value !== undefined && enabled.some(row => row.id === cursorId.value)) return cursorId.value;
  return enabled[0].id;
});

function rememberCursor(id: string): void {
  cursorId.value = id;
  cursorAncestors = indexedTree.value.byId.get(id)?.ancestorIds ?? [];
}

function focusById(id: string): void {
  rememberCursor(id);
  focusedId.value = id;
  focusedAncestors = cursorAncestors;
  void nextTick(() => {
    const target = rows.value.find(row => row.id === id && !row.disabled);
    if (target) rowEls.get(id)?.focus();
  });
}

function resolveFallbackId(
  disappearedId: string,
  savedAncestors: readonly string[],
  enabledIds: readonly string[],
): string | undefined {
  if (!enabledIds.length) return undefined;
  const enabledSet = new Set(enabledIds);
  const ancestors = indexedTree.value.byId.get(disappearedId)?.ancestorIds ?? savedAncestors;
  return ancestors.find(ancestorId => enabledSet.has(ancestorId)) ?? enabledIds[0];
}

// Recover focus and roving tab stop cleanly to the nearest visible enabled ancestor when a row disappears or disables.
watch(
  () => enabledRows.value.map(row => row.id),
  ids => {
    const currentFocused = focusedId.value;
    const currentCursor = cursorId.value;
    const focusedGone = currentFocused !== undefined && !ids.includes(currentFocused);
    const cursorGone = currentCursor !== undefined && !ids.includes(currentCursor);

    if (cursorGone && !focusedGone) {
      const nextCursor = resolveFallbackId(currentCursor, cursorAncestors, ids);
      if (nextCursor !== undefined) rememberCursor(nextCursor);
      else {
        cursorId.value = undefined;
        cursorAncestors = [];
      }
    }

    if (!focusedGone) return;

    const fallback = resolveFallbackId(currentFocused, focusedAncestors, ids);
    focusedId.value = undefined;
    focusedAncestors = [];
    if (fallback !== undefined) {
      rememberCursor(fallback);
    } else {
      cursorId.value = undefined;
      cursorAncestors = [];
    }
    pendingFocusId = fallback;
  },
);

onUpdated(() => {
  if (pendingFocusId === undefined) return;
  const fallback = pendingFocusId;
  pendingFocusId = undefined;
  const container = root.value;
  if (!container) return;
  const { activeElement, body } = container.ownerDocument;
  const detached = activeElement instanceof Node && !activeElement.isConnected;
  const disabledHere =
    activeElement instanceof HTMLButtonElement && activeElement.disabled && container.contains(activeElement);
  if (activeElement && activeElement !== body && !detached && !disabledHere) return;
  if (!body || (activeElement === body && body.hasAttribute("tabindex") && body.matches(":focus"))) return;
  const targetId = enabledRows.value.some(row => row.id === fallback) ? fallback : stopId.value;
  if (targetId !== undefined) {
    rememberCursor(targetId);
    focusedId.value = targetId;
    focusedAncestors = cursorAncestors;
    rowEls.get(targetId)?.focus();
  }
});

function toggle(row: TreeRow): void {
  const keysToMatch = new Set<J3ChoiceValue>();
  for (const node of row.chain) {
    keysToMatch.add(node.selectKey);
    if (!node.hasExplicitValue && !indexedTree.value.explicitKeys.has(node.id)) keysToMatch.add(node.id);
    if (node.hasExplicitValue || !indexedTree.value.explicitKeys.has(node.key)) keysToMatch.add(node.key);
  }
  const isExpanded = open.value.some(entry => keysToMatch.has(entry));
  open.value = isExpanded
    ? open.value.filter(entry => !keysToMatch.has(entry))
    : [...open.value, row.selectKey];
  emit("update:expanded", open.value);
}

function choose(row: TreeRow): void {
  lastSelectedId.value = row.id;
  emit("update:modelValue", row.selectKey);
  emit("select", row.item);
}

function onRowFocus(row: TreeRow): void {
  if (row.disabled) return;
  rememberCursor(row.id);
  focusedId.value = row.id;
  focusedAncestors = cursorAncestors;
}

function onRowBlur(row: TreeRow): void {
  if (focusedId.value === row.id) focusedId.value = undefined;
}

function onRowClick(row: TreeRow): void {
  if (row.disabled) return;
  rememberCursor(row.id);
  if (row.group) toggle(row);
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
  if (event.isComposing || row.disabled) return;

  if (event.key === "ArrowLeft") {
    event.preventDefault();
    event.stopPropagation();
    if (!activeQuery.value && row.group && row.expanded) {
      toggle(row);
    } else {
      const ancestor = findEnabledAncestor(index);
      if (ancestor) focusById(ancestor.id);
    }
    return;
  }

  if (event.key === "ArrowRight") {
    event.preventDefault();
    event.stopPropagation();
    if (row.group) {
      if (!row.expanded) {
        toggle(row);
      } else {
        const child = findFirstEnabledDescendant(index, row.level);
        if (child) focusById(child.id);
      }
    }
    return;
  }

  const enabled = enabledRows.value;
  if (!enabled.length) return;
  const pos = enabled.findIndex(entry => entry.id === row.id);
  if (pos < 0) return;

  let nextPos: number | null = null;
  if (event.key === "ArrowDown") nextPos = (pos + 1) % enabled.length;
  else if (event.key === "ArrowUp") nextPos = (pos - 1 + enabled.length) % enabled.length;
  else if (event.key === "Home") nextPos = 0;
  else if (event.key === "End") nextPos = enabled.length - 1;

  if (nextPos === null) return;
  event.preventDefault();
  event.stopPropagation();
  focusById(enabled[nextPos].id);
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
      :key="row.id"
      :ref="el => setRowRef(row.id, el)"
      type="button"
      role="treeitem"
      :aria-label="row.label"
      :disabled="row.disabled"
      :aria-level="row.level"
      :aria-selected="row.id === selectedId ? 'true' : 'false'"
      :aria-expanded="row.group ? (row.expanded ? 'true' : 'false') : undefined"
      :tabindex="!row.disabled && row.id === stopId ? 0 : -1"
      :style="{ paddingInlineStart: `${(row.level - 1) * 14 + 8}px` }"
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
