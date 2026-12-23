<script setup lang="ts">
import { computed, getCurrentInstance, h, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, reactive, ref, useId, useTemplateRef, watch, type VNode } from "vue";
import { useSelectable } from "../config";
import {
  isCaption, isGroup, itemLabel, itemValue, sidebarNavDefaults,
  type J3SidebarNavCaption, type J3SidebarNavEntry, type J3SidebarNavEvents, type J3SidebarNavGroup,
  type J3SidebarNavItem, type J3SidebarNavProps, type J3SidebarNavSlots, type J3SidebarNavValue,
} from "../metadata/sidebar-nav";
import { canKeepGroups, readGroups, writeGroups } from "../primitives/group-memory";
import { useScrollMemory } from "../primitives/memory";
import { routeLink } from "../primitives/route-link";
import { useAreaKey } from "../primitives/scroll-keys";
import { vJ3Scroll } from "../scroll";
import J3Icon from "./J3Icon.vue";

export type {
  J3RouteLocation, J3SidebarNavCaption, J3SidebarNavEntry, J3SidebarNavGroup, J3SidebarNavItem, J3SidebarNavLink,
  J3SidebarNavProps, J3SidebarNavValue,
} from "../metadata/sidebar-nav";

const props = withDefaults(defineProps<J3SidebarNavProps>(), sidebarNavDefaults);
const emit = defineEmits<J3SidebarNavEvents>();
const slots = defineSlots<J3SidebarNavSlots>();
const selectable = useSelectable("chrome", () => props.selectable);
const root = useTemplateRef<HTMLElement>("root");
// useId is the same on the server and the client, so each title's aria-controls hydrates unchanged.
const uid = useId();
const instance = getCurrentInstance();

// Tell a bound modelValue (even when empty/cleared to undefined) apart from unbound mode: only an unbound nav
// falls back to local state.
const own = ref<J3SidebarNavValue>();
const propTick = ref(0);
onBeforeUpdate(() => { propTick.value += 1; });
const isBound = () => {
  const raw = instance?.vnode.props;
  return !!raw && ("modelValue" in raw || "model-value" in raw);
};
const current = computed<J3SidebarNavValue | undefined>(() => {
  void propTick.value;
  const boundValue = props.modelValue;
  return isBound() ? (boundValue ?? undefined) : own.value;
});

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
      const dom = `${uid}-${++seq}`;
      // As v1.38: a top-level group starts open, a nested one closed, unless the group says otherwise.
      defaults[path] = entry.open ?? !depth;
      return { kind: "group", entry, path, depth, dom, rows: walk(entry.items, [...parents, path]) };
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
const branchKey = computed(() => (active.value ? active.value.parents.join("\0") : null));
// Flat items use the same first-match policy as grouped items so repeated destinations never mark two rows current.
const flatCurrent = computed(() => {
  if (props.groups || current.value == null) return -1;
  return (props.items ?? []).findIndex((item) => itemValue(item) === current.value);
});

// Open groups: what the reader opened and closed, over the defaults. The current item's branch opens, also on the
// server, so the first render and hydration agree. With a scrollKey each history entry keeps its own.
const open = reactive<Record<string, boolean>>({});
const isOpen = (path: string) => open[path] ?? tree.value.defaults[path] ?? false;
const openBranch = () => {
  for (const path of active.value?.parents ?? []) open[path] = true;
};
openBranch();

interface RouteLike {
  href?: unknown;
  fullPath?: unknown;
  path?: unknown;
}

const routerCurrentRoute = (): {
  router: { resolve?: (to: unknown) => { href?: unknown } | null | undefined };
  route: RouteLike;
} | null => {
  const router = instance?.appContext.config.globalProperties.$router as {
    resolve?: (to: unknown) => { href?: unknown } | null | undefined;
    currentRoute?: { value?: RouteLike } | RouteLike;
  } | undefined;
  if (!router || typeof router !== "object") return null;
  const raw = router.currentRoute;
  const route: RouteLike | undefined = raw && typeof raw === "object"
    ? ("value" in raw ? (raw as { value?: RouteLike }).value : (raw as RouteLike))
    : undefined;
  return route && typeof route === "object" ? { router, route } : null;
};

// Only a scrollKey makes the nav remember its scroll position (A8), through the same keys and history memory as
// J3ScrollArea and J3Panel.
const key = useAreaKey(() => props.scrollKey ?? "", () => {
  memory.reread();
  restoreGroups(true);
  arrive();
});
const memory = useScrollMemory(key, root);
let mounted = false;
let navToken = 0;

// The current item still has to be shown: its row may only arrive with later groups.
let unseen = false;
/** This visit: the history entry's own key, or its URL in a browser without the Navigation API. */
const visit = () => (window as Window & { navigation?: { currentEntry?: { key: string } } }).navigation?.currentEntry?.key ?? window.location.href;
// The visit whose position was restored on arrival, until the current item follows it.
let landed: string | null = null;
/**
 * On a mount, a new key, Back or Forward: a remembered position wins, else the current item is shown (A142). The
 * router may set the current item only afterwards.
 */
function arrive() {
  landed = key() && memory.restored.value ? visit() : null;
  if (landed === null) show();
  else unseen = false;
}
function show() {
  unseen = true;
  void nextTick(reveal);
}
/** Brings the current item into view by the smallest scroll, as v1.38 does for a new page or a deep link. */
function reveal() {
  const view = root.value;
  const row = view?.querySelector<HTMLElement>('[aria-current="page"]');
  if (!unseen || !view || !row?.getClientRects().length) return;
  unseen = false;
  if (view.scrollHeight <= view.clientHeight) return;
  const a = row.getBoundingClientRect();
  const b = view.getBoundingClientRect();
  view.scrollTop += Math.min(0, a.top - b.top) + Math.max(0, a.bottom - b.bottom);
}

// Each history entry keeps the groups it shows and the item that was current. Arriving with that item shows them exactly
// as they were left; any other item opens its own branch (Analyst A217, A219).
let groupsKey = "";
/** The item the entry was left with and its group, until another item or the same one in another group is current. */
let named: string | number | undefined;
let namedAt: string | undefined;
/** The entry whose groups are shown. */
let shownAt = "";
/** After Back or Forward the item is still the other page's, until the router changes it or half a second passes. */
let waiting: ReturnType<typeof setTimeout> | undefined;
let saveTimer: ReturnType<typeof setTimeout> | undefined;

/** The current item's group, known once its row is there. */
const at = () => (active.value ? active.value.parents.at(-1) ?? "" : undefined);
/** What the reader left counts only for the item they left, in the group it was in. */
function followItem() {
  if (named !== undefined && named === current.value && (!active.value || at() === namedAt)) return;
  named = undefined;
  openBranch();
}

function stopWaiting() {
  clearTimeout(waiting);
  waiting = undefined;
}

function saveGroups(from?: "reader" | "leaving") {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  // While the key changes, what is shown still belongs to the old one.
  if (!mounted || !groupsKey || !canKeepGroups() || (from !== "leaving" && (key() !== groupsKey || props.scrollKey !== groupsKey))) return;
  // While waiting only the reader changes the entry, and its item stays the one it was left with.
  if (waiting && (from !== "reader" || named === undefined)) return;
  const paths = Object.keys(tree.value.defaults);
  // Without groups there is nothing to keep, and what is kept stays.
  if (!paths.length) return;
  const shown = { ...open };
  for (const path of paths) shown[path] = isOpen(path);
  const stored = readGroups(groupsKey);
  const item = waiting ? named : current.value ?? stored?.current;
  const group = (waiting ? undefined : at()) ?? (item === stored?.current ? stored?.at : undefined);
  writeGroups(groupsKey, { open: shown, ...(item !== undefined && { current: item }), ...(group !== undefined && { at: group }) });
}
/** A click changes the item just before its link navigates. By the next task such a change belongs to the new entry. */
function saveSoon() {
  saveTimer ??= setTimeout(() => saveGroups());
}

/** On a mount or a new key (both fresh), Back or Forward: the groups this entry had. */
function restoreGroups(fresh = false) {
  // The item an unbound nav has just been given still belongs to the key it leaves.
  if (fresh && saveTimer && !isBound()) saveGroups("leaving");
  groupsKey = key();
  shownAt = visit();
  stopWaiting();
  named = undefined;
  clearTimeout(saveTimer);
  saveTimer = undefined;
  if (!groupsKey || !canKeepGroups()) return;
  const stored = readGroups(groupsKey);
  const focused = root.value?.contains(document.activeElement) ? document.activeElement as HTMLElement : null;
  if (stored || fresh) {
    for (const path of Object.keys(open)) delete open[path];
    Object.assign(open, stored?.open);
    if (!isBound()) own.value = stored?.current;
  }
  named = stored?.current;
  namedAt = stored?.at;
  if (!fresh && (named === undefined || named !== current.value)) {
    waiting = setTimeout(() => {
      stopWaiting();
      named = undefined;
      openBranch();
      saveGroups();
    }, 500);
  } else if (current.value !== undefined) followItem();
  saveGroups();
  if (focused) void nextTick(() => rescueFocus(focused));
}

/** Focus never stays on a row that a restored group hides: it goes to that group's title, or to the nav. */
function rescueFocus(focused: HTMLElement) {
  const view = root.value;
  const active = document.activeElement;
  if (!view || (active !== focused && active !== document.body)) return;
  let hidden: Element | null = null;
  for (let el: Element | null = focused; el && el !== view; el = el.parentElement) if (el.hasAttribute("hidden")) hidden = el;
  if (!hidden) return;
  const title = hidden.previousElementSibling as HTMLButtonElement | null;
  if (title && !title.disabled) {
    title.focus({ preventScroll: true });
    return;
  }
  if (!view.hasAttribute("tabindex")) {
    view.tabIndex = -1;
    view.addEventListener("blur", () => view.removeAttribute("tabindex"), { once: true });
  }
  view.focus({ preventScroll: true });
}

const navigationEvents = () => (window as Window & { navigation?: EventTarget }).navigation;
let pushTimer: ReturnType<typeof setTimeout> | undefined;
/** A push starts with the groups that are shown. A new page then opens and shows the current item's branch. */
const onEntryChange = (event: Event) => {
  if ((event as Event & { navigationType?: string }).navigationType !== "push" || !key() || !canKeepGroups()) return;
  stopWaiting();
  named = undefined;
  shownAt = visit();
  saveGroups();
  clearTimeout(pushTimer);
  // Not in a microtask: a fragment link fires popstate right after this event, and changes nothing here.
  pushTimer = setTimeout(() => {
    openBranch();
    saveGroups();
    landed = null;
    show();
  });
};
const onPopstate = () => {
  clearTimeout(pushTimer);
  // A fragment link is a new visit to the same page: the list stays where it is.
  if (!key() || memory.pushed()) return;
  // A link to the fragment already shown fires popstate too, on the same entry.
  if (visit() !== shownAt) restoreGroups();
  arrive();
};
onMounted(() => {
  mounted = true;
  window.addEventListener("popstate", onPopstate);
  navigationEvents()?.addEventListener("currententrychange", onEntryChange);
  restoreGroups(true);
  arrive();
});
onBeforeUnmount(() => {
  if (saveTimer) saveGroups("leaving");
  stopWaiting();
  mounted = false;
  clearTimeout(pushTimer);
  window.removeEventListener("popstate", onPopstate);
  navigationEvents()?.removeEventListener("currententrychange", onEntryChange);
});
watch(tree, saveSoon);
watch([current, branchKey], ([nextCurrent, nextBranch], [previous]) => {
  if (nextCurrent !== undefined && nextCurrent !== previous) stopWaiting();
  // Also when the item or its groups arrive late.
  if (!waiting && nextCurrent !== undefined) followItem();
  saveSoon();
  if (nextCurrent === previous) {
    // The branch alone changed, as when groups arrive late.
    if (nextBranch !== null && (unseen || !memory.restored.value)) show();
    return;
  }
  unseen = false;
  // A model cleared while the next page loads has nothing to show yet.
  if (nextCurrent === undefined) return;
  const returned = landed === visit();
  landed = null;
  if (!returned) show();
});

function toggle(path: string, button: HTMLElement) {
  const next = !isOpen(path);
  // Collapsing keeps focus on the title, so it never stays on a row that is now hidden.
  if (!next) button.focus({ preventScroll: true });
  open[path] = next;
  saveGroups("reader");
}

function choose(item: J3SidebarNavItem) {
  const value = itemValue(item);
  landed = null;
  if (!isBound()) {
    own.value = value;
    // At once: a drawer can close before the watcher runs.
    stopWaiting();
    saveSoon();
  }
  emit("update:modelValue", value);
  emit("select", item);
}

const counts = new Intl.NumberFormat("en-US", { maximumFractionDigits: 15 });
const countText = (n: number) => (Number.isFinite(n) ? counts.format(n || 0).replace(/^-/, "−") : String(n));
const meta = (count: number | undefined) => count == null ? null
  : h("span", { class: "j3-sidebar-nav-meta" }, [h("small", { class: "j3-sidebar-nav-count" }, countText(count))]);

const resolveHrefUrl = (href?: string): string | null => {
  if (!href || typeof window === "undefined") return null;
  try {
    return new URL(href, window.location.href).href;
  } catch {
    return null;
  }
};

const routerCurrentHref = (): string | null => {
  const cur = routerCurrentRoute();
  if (!cur) return null;
  const { router, route } = cur;
  if (typeof route.href === "string" && route.href) return route.href;
  const loc = typeof route.fullPath === "string" && route.fullPath
    ? route.fullPath
    : (typeof route.path === "string" && route.path ? route.path : null);
  if (!loc) return null;
  if (typeof router.resolve === "function") {
    try {
      const resolved = router.resolve(loc);
      if (typeof resolved?.href === "string" && resolved.href) return resolved.href;
    } catch {
      // Fall back to the route's own path below.
    }
  }
  return loc;
};

function leaf(item: J3SidebarNavItem, isCurrent: boolean, grouped: boolean, path?: string): VNode {
  const entry = typeof item === "string" ? undefined : item;
  const off = !!entry?.disabled;
  const link = off ? null : routeLink(entry?.to, entry?.href);
  return h(link ? "a" : "button", {
    key: path,
    href: link?.href,
    target: link?.target,
    rel: link?.rel,
    type: link ? undefined : "button",
    class: "j3-sidebar-nav-item",
    "aria-current": isCurrent ? "page" : undefined,
    disabled: off || undefined,
    "aria-disabled": off ? "true" : undefined,
    onClick: (event: MouseEvent) => {
      if (off) {
        event.preventDefault();
        return;
      }
      // A link opened in a new tab or window stays native and changes nothing here.
      if (link && (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button)) return;
      const expectedHref = link?.href;
      const expectedUrl = resolveHrefUrl(expectedHref);
      const beforeLocation = typeof window !== "undefined" ? window.location.href : null;
      const beforeHistoryState = typeof window !== "undefined" ? window.history.state : undefined;
      const beforeCurrent = current.value;
      const clickedValue = itemValue(item);
      const navigation = link?.onClick?.(event);
      // Wait until a guarded or async router navigation commits, and reconcile with the committed destination and
      // the route-derived model so a guarded redirect never overwrites them.
      if (navigation && typeof (navigation as PromiseLike<unknown>).then === "function") {
        const token = ++navToken;
        void Promise.resolve(navigation).then(async (failure) => {
          if (failure || !mounted || token !== navToken) return;
          const committedRouteHref = routerCurrentHref();
          if (committedRouteHref && expectedHref) {
            const committedRouteUrl = resolveHrefUrl(committedRouteHref);
            if (committedRouteUrl && expectedUrl ? committedRouteUrl !== expectedUrl : committedRouteHref !== expectedHref) {
              return;
            }
          }
          if (expectedUrl && typeof window !== "undefined") {
            const afterLocation = window.location.href;
            if (afterLocation !== expectedUrl && (afterLocation !== beforeLocation || window.history.state !== beforeHistoryState)) {
              return;
            }
          }
          if (isBound()) {
            if (current.value !== clickedValue) {
              await nextTick();
              if (!mounted || token !== navToken) return;
            }
            if (current.value !== beforeCurrent && current.value !== clickedValue) return;
          }
          choose(item);
        }, () => {});
        return;
      }
      navToken += 1;
      choose(item);
    },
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
        onClick: (event: MouseEvent) => {
          if (group.disabled) return;
          toggle(node.path, event.currentTarget as HTMLElement);
        },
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
        // Escape inside an enabled group collapses it and returns focus to its title. A disabled group stays inert
        // and lets Escape bubble to the nearest eligible ancestor so focus never stays in hidden rows.
        onKeydown: (event: KeyboardEvent) => {
          if (event.key !== "Escape" || group.disabled) return;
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
  : (props.items ?? []).map((item, index) => leaf(item, index === flatCurrent.value, false, `/item/${index}`)));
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
