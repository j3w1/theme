<script setup lang="ts">
import { computed, h, nextTick, onMounted, reactive, ref, useId, useTemplateRef, watch, type VNode } from "vue";
import { useSelectable } from "../config";
import {
  isCaption, isGroup, itemLabel, itemValue, sidebarNavDefaults,
  type J3SidebarNavCaption, type J3SidebarNavEntry, type J3SidebarNavEvents, type J3SidebarNavGroup,
  type J3SidebarNavItem, type J3SidebarNavProps, type J3SidebarNavSlots, type J3SidebarNavValue,
} from "../metadata/sidebar-nav";
import { useScrollMemory, useSidebarMemory } from "../primitives/memory";
import { useAreaKey } from "../primitives/scroll-keys";
import { linkAttrs } from "../primitives/url";
import { vJ3Scroll } from "../scroll";
import J3Icon from "./J3Icon.vue";

export type {
  J3SidebarNavCaption, J3SidebarNavEntry, J3SidebarNavGroup, J3SidebarNavItem, J3SidebarNavLink, J3SidebarNavProps,
  J3SidebarNavValue,
} from "../metadata/sidebar-nav";

const props = withDefaults(defineProps<J3SidebarNavProps>(), sidebarNavDefaults);
const emit = defineEmits<J3SidebarNavEvents>();
const slots = defineSlots<J3SidebarNavSlots>();
const selectable = useSelectable("chrome", () => props.selectable);
const root = useTemplateRef<HTMLElement>("root");
// useId is the same on the server and the client, so each title's aria-controls hydrates unchanged.
const uid = useId();

// Unset modelValue leaves the current item here; a bound v-model owns it.
const own = ref<J3SidebarNavValue>();
const current = computed(() => props.modelValue ?? own.value);

interface Node {
  kind: "item" | "caption" | "group";
  entry: J3SidebarNavEntry;
  /** The group ids from the top down, then the row's index: open state is kept by a group's path. */
  path: string;
  depth: number;
  dom?: string;
  rows?: Node[];
}

const tree = computed(() => {
  const defaults: Record<string, boolean> = {};
  const paths = new Map<J3SidebarNavValue, { path: string; parents: string[] }>();
  let seq = 0;
  const walk = (entries: readonly J3SidebarNavEntry[], parents: string[]): Node[] => entries.map((entry, index): Node => {
    const at = parents.at(-1) ?? "";
    const depth = parents.length;
    if (isGroup(entry)) {
      const path = `${at}/${encodeURIComponent(entry.id)}`;
      // As v1.38: a top-level group starts open, a nested one closed, unless the group says otherwise.
      defaults[path] = entry.open ?? !depth;
      return { kind: "group", entry, path, depth, dom: `${uid}-${++seq}`, rows: walk(entry.items, [...parents, path]) };
    }
    if (isCaption(entry)) return { kind: "caption", entry, path: `${at}/caption/${index}`, depth };
    const path = `${at}/item/${index}`;
    const value = itemValue(entry);
    // The first row with the current value is the current one.
    if (!paths.has(value)) paths.set(value, { path, parents });
    return { kind: "item", entry, path, depth };
  });
  return { nodes: walk(props.groups ?? [], []), defaults, paths };
});
const active = computed(() => (current.value == null ? undefined : tree.value.paths.get(current.value)));

// Open groups: what the reader opened and closed, over the defaults. The current item's branch opens, also on the
// server, so the first render and hydration agree.
const open = reactive<Record<string, boolean>>({});
const isOpen = (path: string) => open[path] ?? tree.value.defaults[path] ?? false;
const openBranch = () => {
  for (const path of active.value?.parents ?? []) open[path] = true;
};
openBranch();

// Memory by scrollKey only (A8): the scroll position through the same keys and history memory as J3ScrollArea,
// and the open groups beside it under the same key. Without a scrollKey nothing is kept.
const key = useAreaKey(() => props.scrollKey ?? "", () => {
  scrollMemory.reread();
  groupMemory.read();
});
const scrollMemory = useScrollMemory(key, root);
const groupMemory = useSidebarMemory(key);
const currentText = () => (current.value == null ? null : String(current.value));
let mounted = false;

function remember() {
  if (!mounted || !key()) return;
  const groups = Object.keys(tree.value.defaults).filter(isOpen);
  groupMemory.save({ groups, current: currentText(), top: 0 });
}

/** A record kept for this entry and this current item restores its open groups; returns whether one did. */
function restore(): boolean {
  const saved = groupMemory.state.value;
  if (!key() || saved.current === null || saved.current !== currentText()) return false;
  for (const path of Object.keys(tree.value.defaults)) open[path] = saved.groups.includes(path);
  return true;
}

/** Brings the current item into view by the smallest scroll, as v1.38 does for a new page or a deep link. */
function reveal() {
  const view = root.value;
  if (!view || view.scrollHeight <= view.clientHeight) return;
  const row = view.querySelector<HTMLElement>('[aria-current="page"]');
  if (!row?.getClientRects().length) return;
  const a = row.getBoundingClientRect();
  const b = view.getBoundingClientRect();
  view.scrollTop += Math.min(0, a.top - b.top) + Math.max(0, a.bottom - b.bottom);
}

onMounted(() => {
  mounted = true;
  if (!restore()) {
    openBranch();
    void nextTick(reveal);
  }
  remember();
});
// Back, Forward, a reload or a new key read the entry's record again.
watch(() => groupMemory.state.value, () => restore());
watch(current, () => {
  openBranch();
  remember();
  void nextTick(reveal);
});
watch(tree, openBranch);

function toggle(path: string, button: HTMLElement) {
  const next = !isOpen(path);
  // Collapsing keeps focus on the title, so it never stays on a row that is now hidden.
  if (!next) button.focus({ preventScroll: true });
  open[path] = next;
  remember();
}

function choose(event: MouseEvent, item: J3SidebarNavItem, link: boolean, off: boolean) {
  if (off) {
    event.preventDefault();
    return;
  }
  // A link opened in a new tab or window stays native and changes nothing here.
  if (link && (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button)) return;
  const value = itemValue(item);
  own.value = value;
  emit("update:modelValue", value);
  emit("select", item);
}

const counts = new Intl.NumberFormat("en-US", { maximumFractionDigits: 15 });
const countText = (n: number) => (Number.isFinite(n) ? counts.format(n || 0).replace(/^-/, "−") : String(n));
const meta = (count: number | undefined) => count == null ? null
  : h("span", { class: "j3-sidebar-nav-meta" }, [h("small", { class: "j3-sidebar-nav-count" }, countText(count))]);

function leaf(item: J3SidebarNavItem, isCurrent: boolean, grouped: boolean, path?: string): VNode {
  const entry = typeof item === "string" ? undefined : item;
  const off = !!entry?.disabled;
  const link = off ? null : linkAttrs(entry?.href);
  return h(link ? "a" : "button", {
    key: path,
    href: link?.href,
    target: link?.external ? "_blank" : undefined,
    rel: link?.external ? "noopener noreferrer" : undefined,
    type: link ? undefined : "button",
    class: "j3-sidebar-nav-item",
    "aria-current": isCurrent ? "page" : undefined,
    disabled: off || undefined,
    "aria-disabled": off ? "true" : undefined,
    onClick: (event: MouseEvent) => choose(event, item, !!link, off),
  }, (slots.item?.({ item }) as VNode[] | undefined) ?? [
    entry?.icon ? h(J3Icon, { name: entry.icon, size: 14 }) : null,
    h("span", { class: "j3-sidebar-nav-label" }, itemLabel(item)),
    // A flat list's count is v1.38's badge pill, which waits for J3Badge (C3).
    grouped ? meta(entry?.count) : null,
  ]);
}

function draw(nodes: Node[]): VNode[] {
  return nodes.map((node) => {
    if (node.kind === "caption") return h("div", { key: node.path, class: "j3-sidebar-nav-caption" }, (node.entry as J3SidebarNavCaption).caption);
    if (node.kind === "item") return leaf(node.entry as J3SidebarNavItem, active.value?.path === node.path, true, node.path);
    const group = node.entry as J3SidebarNavGroup;
    const opened = isOpen(node.path);
    const nested = node.depth > 0;
    const arrow = h("i", { class: "j3-sidebar-nav-arrow", "aria-hidden": "true" });
    return h("div", {
      key: node.path,
      class: ["j3-sidebar-nav-group", {
        "j3-sidebar-nav-group--nested": nested,
        "j3-sidebar-nav-group--open": opened,
        "j3-sidebar-nav-group--holds": !!active.value?.parents.includes(node.path),
      }],
    }, [
      h("button", {
        type: "button",
        class: "j3-sidebar-nav-title",
        disabled: group.disabled || undefined,
        "aria-expanded": String(opened),
        "aria-controls": node.dom,
        onClick: (event: MouseEvent) => toggle(node.path, event.currentTarget as HTMLElement),
      }, [
        nested ? arrow : null,
        group.icon ? h(J3Icon, { name: group.icon, size: 12 }) : null,
        h("span", { class: "j3-sidebar-nav-label" }, group.label),
        meta(group.count),
        nested ? null : arrow,
      ]),
      h("div", {
        id: node.dom,
        class: "j3-sidebar-nav-rows",
        hidden: !opened,
        // Escape inside a group collapses it and returns focus to its title.
        onKeydown: (event: KeyboardEvent) => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          event.stopPropagation();
          toggle(node.path, (event.currentTarget as HTMLElement).previousElementSibling as HTMLElement);
        },
      }, draw(node.rows ?? [])),
    ]);
  });
}

const Rows = () => (props.groups
  ? draw(tree.value.nodes)
  : (props.items ?? []).map((item, index) => leaf(item, current.value != null && itemValue(item) === current.value, false, `/item/${index}`)));
</script>

<template>
  <nav
    ref="root"
    v-j3-scroll
    :class="['j3-sidebar-nav', { 'j3-sidebar-nav--groups': groups }]"
    data-j3-cmp="J3SidebarNav"
    :data-j3-selectable="String(selectable)"
    :aria-label="label || 'Pages'"
  >
    <Rows />
  </nav>
</template>
