<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef, watch, type ComponentPublicInstance } from "vue";
import { useSelectable } from "../config";
import {
  flattenJsonTree,
  jsonViewerDefaults,
  resolveExpandDepth,
  safeJsonStringify,
  type J3JsonTreeRow,
  type J3JsonViewerEvents,
  type J3JsonViewerProps,
} from "../metadata/json-viewer";
import { vJ3Scroll } from "../scroll";
import J3CopyButton from "./J3CopyButton.vue";

defineOptions({ name: "J3JsonViewer" });

export type {
  J3JsonLiteralKind,
  J3JsonSelectPayload,
  J3JsonTreeRow,
  J3JsonViewerEvents,
  J3JsonViewerProps,
} from "../metadata/json-viewer";

const props = withDefaults(defineProps<J3JsonViewerProps>(), jsonViewerDefaults);
const emit = defineEmits<J3JsonViewerEvents>();
defineSlots<Record<never, never>>();

const treeId = useId();
const treeRef = useTemplateRef<HTMLElement>("tree");
const resolvedSelectable = useSelectable("content", () => props.selectable);
const closed = ref<Set<string>>(new Set());
const opened = ref<Set<string>>(new Set());
const picked = ref<string>("");
const activePath = ref<string>("$");
const rowElements = new Map<string, HTMLElement>();

const depthLimit = computed(() => resolveExpandDepth(props.expandDepth));

function isOpen(path: string, depth: number): boolean {
  return opened.value.has(path) || (depth < depthLimit.value && !closed.value.has(path));
}

function flip(path: string, depth: number): void {
  const currentlyOpen = isOpen(path, depth);
  const nextClosed = new Set(closed.value);
  const nextOpened = new Set(opened.value);
  if (currentlyOpen) {
    nextClosed.add(path);
    nextOpened.delete(path);
  } else {
    nextOpened.add(path);
    nextClosed.delete(path);
  }
  closed.value = nextClosed;
  opened.value = nextOpened;
}

const rows = computed(() => flattenJsonTree(props.value, isOpen));
const interactiveRows = computed(() => rows.value.filter((row) => row.kind !== "close"));
const rowIdMap = computed(() => {
  const map = new Map<string, string>();
  const list = interactiveRows.value;
  for (let i = 0; i < list.length; i += 1) {
    map.set(list[i].path, `${treeId}-row-${i}`);
  }
  return map;
});
const resolvedActivePath = computed(() => {
  const list = interactiveRows.value;
  if (list.some((row) => row.path === activePath.value)) return activePath.value;
  return list[0]?.path ?? "$";
});
const serializedRoot = computed(() => (props.copyable ? safeJsonStringify(props.value === undefined ? {} : props.value) : ""));

function findSurvivingTarget(prevList: readonly J3JsonTreeRow[], nextList: readonly J3JsonTreeRow[], missingPath: string): string {
  const nextPaths = new Set(nextList.map((row) => row.path));
  const parentByPath = new Map<string, string | null>();
  for (let i = 0; i < prevList.length; i += 1) {
    parentByPath.set(prevList[i].path, prevList[i].parentPath);
  }
  let cursor: string | null | undefined = parentByPath.get(missingPath);
  while (cursor) {
    if (nextPaths.has(cursor)) return cursor;
    cursor = parentByPath.get(cursor);
  }
  return nextList[0]?.path ?? "$";
}

watch(
  interactiveRows,
  (nextList, prevList) => {
    if (!prevList) return;
    const focused = typeof document !== "undefined" ? document.activeElement : null;
    const focusedRowEl =
      focused instanceof HTMLElement && treeRef.value?.contains(focused)
        ? focused.closest<HTMLElement>("[data-j3-json-path]")
        : null;
    const focusedPath = focusedRowEl?.getAttribute("data-j3-json-path") ?? null;
    const nextPaths = new Set(nextList.map((row) => row.path));

    const trackedPath = focusedPath ?? activePath.value;
    if (!nextPaths.has(trackedPath)) {
      const fallback = findSurvivingTarget(prevList, nextList, trackedPath);
      activePath.value = fallback;
      if (focusedRowEl) {
        void nextTick(() => {
          rowElements.get(fallback)?.focus();
        });
      }
      return;
    }

    // If focus sat on a descendant control (such as a disclosure button) that unmounts when the
    // surviving row becomes an empty container or leaf, restore focus to the surviving row (a4.1).
    if (focusedRowEl && focusedPath && focused instanceof HTMLElement && focused !== focusedRowEl) {
      void nextTick(() => {
        if (!focused.isConnected) {
          activePath.value = focusedPath;
          rowElements.get(focusedPath)?.focus();
        }
      });
    }
  },
  { flush: "pre" },
);

function rowIdOf(path: string): string {
  return rowIdMap.value.get(path) ?? `${treeId}-row-root`;
}

function childIdsFor(row: J3JsonTreeRow): string {
  const map = rowIdMap.value;
  const ids: string[] = [];
  for (let i = 0; i < row.childPaths.length; i += 1) {
    const id = map.get(row.childPaths[i]);
    if (id) ids.push(id);
  }
  return ids.join(" ");
}

function rowPathAttr(path: string): Record<string, string> {
  return { "data-j3-json-path": path };
}

function setRowRef(path: string, el: Element | ComponentPublicInstance | null): void {
  if (el instanceof HTMLElement) {
    rowElements.set(path, el);
  } else {
    rowElements.delete(path);
  }
}

function focusRow(path: string): void {
  activePath.value = path;
  void nextTick(() => {
    rowElements.get(path)?.focus();
  });
}

function selectRow(row: J3JsonTreeRow): void {
  picked.value = row.path;
  activePath.value = row.path;
  emit("select", { path: row.path, value: row.value });
}

function onToggleClick(row: J3JsonTreeRow): void {
  activePath.value = row.path;
  flip(row.path, row.depth);
}

function onRowKeydown(event: KeyboardEvent, row: J3JsonTreeRow): void {
  const target = event.target as HTMLElement | null;
  if (target?.closest(".j3-json-actions")) return;

  const list = interactiveRows.value;
  const index = list.findIndex((item) => item.path === row.path);
  if (index < 0) return;

  if (event.key === "ArrowDown") {
    event.preventDefault();
    const next = list[Math.min(list.length - 1, index + 1)];
    if (next) focusRow(next.path);
    return;
  }
  if (event.key === "ArrowUp") {
    event.preventDefault();
    const prev = list[Math.max(0, index - 1)];
    if (prev) focusRow(prev.path);
    return;
  }
  if (event.key === "Home") {
    event.preventDefault();
    const first = list[0];
    if (first) focusRow(first.path);
    return;
  }
  if (event.key === "End") {
    event.preventDefault();
    const last = list[list.length - 1];
    if (last) focusRow(last.path);
    return;
  }
  if (event.key === "ArrowRight") {
    event.preventDefault();
    if (row.expandable && !row.open) {
      flip(row.path, row.depth);
    } else if (row.expandable && row.open) {
      const firstChild = list[index + 1];
      if (firstChild && firstChild.parentPath === row.path) {
        focusRow(firstChild.path);
      }
    }
    return;
  }
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    if (row.expandable && row.open) {
      flip(row.path, row.depth);
    } else if (row.parentPath) {
      focusRow(row.parentPath);
    }
    return;
  }
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    selectRow(row);
    if (row.expandable) {
      flip(row.path, row.depth);
    }
  }
}
</script>

<template>
  <div
    ref="tree"
    v-j3-scroll
    class="j3-json-viewer"
    role="tree"
    :aria-label="label || 'JSON'"
    data-j3-cmp="J3JsonViewer"
    :data-j3-selectable="String(resolvedSelectable)"
  >
    <template v-for="row in rows" :key="row.rowKey">
      <div
        v-if="row.kind === 'close'"
        class="j3-json-line"
        aria-hidden="true"
        :style="{ paddingInlineStart: `${row.depth * 16}px` }"
      >
        <i class="j3-json-gap" aria-hidden="true" /><span class="j3-json-brace">{{ row.isArray ? "]" : "}" }}</span><span v-if="!row.last" class="j3-json-colon">,</span>
      </div>
      <div
        v-else
        :id="rowIdOf(row.path)"
        :ref="(el) => setRowRef(row.path, el)"
        :class="['j3-json-line', { 'j3-json-line--picked': picked === row.path }]"
        role="treeitem"
        :tabindex="resolvedActivePath === row.path ? 0 : -1"
        :aria-level="row.depth + 1"
        :aria-posinset="row.posInSet"
        :aria-setsize="row.setSize"
        :aria-expanded="row.expandable ? row.open : undefined"
        :aria-selected="picked === row.path ? 'true' : 'false'"
        v-bind="rowPathAttr(row.path)"
        :style="{ paddingInlineStart: `${row.depth * 16}px` }"
        @click="selectRow(row)"
        @keydown="onRowKeydown($event, row)"
      >
        <button
          v-if="row.expandable"
          type="button"
          tabindex="-1"
          class="j3-json-toggle"
          :aria-expanded="row.open"
          :aria-label="`${row.open ? 'Collapse' : 'Expand'} ${row.propKey ?? 'root'}`"
          @click.stop="onToggleClick(row)"
        >{{ row.open ? "▾" : "▸" }}</button><i v-else class="j3-json-gap" aria-hidden="true" /><template v-if="row.propKey != null"><span class="j3-json-key">{{ JSON.stringify(row.propKey) }}</span><span class="j3-json-colon"> : </span></template><template v-if="row.kind === 'leaf'"><code :class="['j3-json-value', `j3-json-value--${row.literalKind}`]">{{ row.literalText }}</code><span v-if="!row.last" class="j3-json-colon">,</span></template><template v-else-if="!row.expandable"><span class="j3-json-brace">{{ row.isArray ? "[]" : "{}" }}</span><small v-if="row.depth === 0" class="j3-json-count">{{ ` ${row.countLabel}` }}</small><span v-if="!row.last" class="j3-json-colon">,</span></template><template v-else-if="!row.open"><span class="j3-json-brace">{{ row.isArray ? "[" : "{" }}</span><small class="j3-json-count">{{ ` ${row.countLabel} ` }}</small><span class="j3-json-brace">{{ row.isArray ? "]" : "}" }}</span><span v-if="!row.last" class="j3-json-colon">,</span></template><template v-else><span class="j3-json-brace">{{ row.isArray ? "[" : "{" }}</span><small v-if="row.depth === 0" class="j3-json-count">{{ ` ${row.countLabel}` }}</small></template><span
          v-if="copyable && row.depth > 0 && picked === row.path"
          class="j3-json-actions"
          @click.stop
        ><J3CopyButton :text="row.path" label="Copy path" show-label /></span><span
          v-if="copyable && row.depth === 0"
          class="j3-json-actions j3-json-all"
          @click.stop
        ><J3CopyButton :text="serializedRoot" label="Copy $" show-label /></span><span
          v-if="row.expandable && row.open && row.childPaths.length"
          class="j3-json-sr"
          role="group"
          :aria-owns="childIdsFor(row)"
        />
      </div>
    </template>
  </div>
</template>
