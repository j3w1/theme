<script setup lang="ts">
import { computed, getCurrentInstance, h, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, reactive, ref, useId, useTemplateRef, watch, type Ref, type VNode } from "vue";
import { useSelectable } from "../config";
import {
  isCaption, isGroup, itemLabel, itemValue, sidebarNavDefaults,
  type J3SidebarNavCaption, type J3SidebarNavEntry, type J3SidebarNavEvents, type J3SidebarNavGroup,
  type J3SidebarNavItem, type J3SidebarNavProps, type J3SidebarNavSlots, type J3SidebarNavValue,
} from "../metadata/sidebar-nav";
import { externalLinkChildren } from "../primitives/external-link";
import { canKeepGroups, readGroups, writeGroups, writeGroupsNext } from "../primitives/group-memory";
import { useScrollMemory } from "../primitives/memory";
import { plainNumber } from "../primitives/number";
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
const NEW_TAB = { arrow: "j3-sidebar-nav-out", srOnly: "j3-sidebar-nav-sr" };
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
      // The letter matters: Vue itself names ids "v-9-2" inside an async part of the page.
      const dom = `${uid}-g${++seq}`;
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
// A closed group has no rows until it is first opened, so long menus stay out of the page. After that it keeps them.
const drawn = new Set<string>();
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
}, undefined, () => memory.close());
const memory = useScrollMemory(key, root);
let mounted = false;
let navToken = 0;

// The current item still has to be shown: its row may only arrive with later groups.
let unseen = false;
/** This visit: the history entry's own key, or its URL in a browser without the Navigation API. */
const visit = () => (window as Window & { navigation?: { currentEntry?: { key: string } } }).navigation?.currentEntry?.key ?? window.location.href;
// The visit whose position was restored on arrival, until the current item follows it.
let landed: string | null = null;
// Where a mount, Back or Forward arrived, until the current item follows it, and whether the scroll area around the nav
// had a place to put back there.
interface Arrival { href: string; kept?: boolean }
let reached: Arrival | null = null;
// The arrival a waiting or coming reveal is for; none after a push.
let shownFor: Arrival | null = null;
// When the current item last changed.
let changedAt = -Infinity;
function reach(event?: Event) {
  const arrival: Arrival = { href: window.location.href };
  shownFor = arrival;
  // A router that heard of this Back or Forward first has changed the current item since the event began.
  reached = event && changedAt >= event.timeStamp ? null : arrival;
  requestAnimationFrame(() => note(arrival));
}
/** Runs a frame after the arrival, when the area has read its place, and before a reveal moves the area. */
function note(arrival: Arrival) {
  arrival.kept ??= !!(root.value && areaOf(root.value)?.restored.value);
}
/**
 * On a mount, a new key, Back or Forward: a remembered position wins, else the current item is shown (A142). The
 * router may set the current item only afterwards.
 */
function arrive(arrival = reached) {
  landed = key() && memory.restored.value ? visit() : null;
  if (landed === null) show(arrival);
  else unseen = false;
}
function show(arrival: Arrival | null) {
  unseen = true;
  shownFor = arrival;
  void nextTick(reveal);
}
/** Brings the current item into view by the smallest scroll, as v1.38 does for a new page or a deep link. */
function reveal() {
  const nav = root.value;
  const row = nav?.querySelector<HTMLElement>('[aria-current="page"]');
  if (!unseen || !nav || !row?.getClientRects().length) return;
  unseen = false;
  if (nav.scrollHeight > nav.clientHeight) {
    place(nav, row);
    return;
  }
  const area = areaOf(nav);
  if (!area) return;
  requestAnimationFrame(() => {
    if (shownFor) note(shownFor);
    if (row.isConnected && !shownFor?.kept) place(area.view.value, row, area.hush);
  });
}
function place(view: HTMLElement, row: HTMLElement, before?: () => void) {
  const a = row.getBoundingClientRect();
  const b = view.getBoundingClientRect();
  const by = Math.min(0, a.top - b.top) + Math.max(0, a.bottom - b.bottom);
  if (!by) return;
  before?.();
  view.scrollTop += by;
}

interface Area { view: Ref<HTMLElement>; restored: Ref<boolean>; hush: () => void }
/** The J3ScrollArea that holds this nav and nothing else. An area shared with other content is not the nav's to scroll. */
function areaOf(nav: HTMLElement): Area | null {
  const content = nav.parentElement;
  const alone = [...content?.childNodes ?? []].every((node) =>
    node === nav || (node instanceof Element ? node.classList.contains("j3-scroll-overlay") : node.nodeType === 8 || !node.textContent?.trim()));
  if (!alone) return null;
  for (let at = instance?.parent; at; at = at.parent) {
    const view = at.exposed?.view as Ref<HTMLElement | null> | undefined;
    if (view?.value && view.value === content?.parentElement) return at.exposed as unknown as Area;
  }
  return null;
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
  // A nav without modelValue shows this item again, so it may only reach the entry its link leads to.
  const write = from === "leaving" && !isBound() ? writeGroupsNext : writeGroups;
  write(groupsKey, { open: shown, ...(item !== undefined && { current: item }), ...(group !== undefined && { at: group }) });
}
/** A click changes the item just before its link navigates. By the next task such a change belongs to the new entry. */
function saveSoon() {
  saveTimer ??= setTimeout(() => saveGroups());
}

/**
 * The list's kept place belongs to these groups. While they are drawn, the browser may not move it for a group that opens
 * or closes above. Two frames: the first one draws them.
 */
let held = 0;
function holdPlace() {
  const view = root.value;
  if (!view) return;
  view.style.setProperty("overflow-anchor", "none");
  cancelAnimationFrame(held);
  held = requestAnimationFrame(() => {
    held = requestAnimationFrame(() => view.style.removeProperty("overflow-anchor"));
  });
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
    holdPlace();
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
    landed = reached = null;
    show(null);
  });
};
const onPopstate = (event: Event) => {
  clearTimeout(pushTimer);
  // A fragment link is a new visit to the same page: the list stays where it is.
  if (key() && memory.pushed()) return;
  reach(event);
  if (!key()) return;
  // A link to the fragment already shown fires popstate too, on the same entry.
  if (visit() !== shownAt) restoreGroups();
  arrive(shownFor);
};
onMounted(() => {
  mounted = true;
  window.addEventListener("popstate", onPopstate);
  navigationEvents()?.addEventListener("currententrychange", onEntryChange);
  restoreGroups(true);
  reach();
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
    if (nextBranch !== null && (unseen || !memory.restored.value)) show(shownFor);
    return;
  }
  unseen = false;
  // A model cleared while the next page loads has nothing to show yet.
  if (nextCurrent === undefined) return;
  changedAt = performance.now();
  const returned = landed === visit();
  const arrival = reached?.href === window.location.href ? reached : null;
  landed = reached = null;
  if (!returned) show(arrival);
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
  landed = reached = null;
  if (!isBound()) {
    own.value = value;
    // At once: a drawer can close before the watcher runs.
    stopWaiting();
    saveSoon();
  }
  emit("update:modelValue", value);
  emit("select", item);
}

const badge = (count: number | undefined) => count == null ? null : h("small", { class: "j3-sidebar-nav-count" }, plainNumber(count));
const meta = (count: number | undefined) => count == null ? null : h("span", { class: "j3-sidebar-nav-meta" }, [badge(count)]);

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
  const newTab = link?.target === "_blank";
  // The arrow and the spoken text without their label, which is a slot's content or the span below.
  const mark = externalLinkChildren(null, newTab, NEW_TAB).slice(1) as VNode[];
  const slotted = slots.item?.({ item }) as VNode[] | undefined;
  return h(link ? "a" : "button", {
    key: path,
    href: link?.href,
    target: link?.target,
    rel: link?.rel,
    type: link ? undefined : "button",
    class: ["j3-sidebar-nav-item", { "j3-sidebar-nav-item--external": newTab }],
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
  }, slotted ? [...slotted, ...mark] : [
    entry?.icon ? h(J3Icon, { name: entry.icon, size: 14 }) : null,
    h("span", { class: "j3-sidebar-nav-label" }, itemLabel(item)),
    ...mark,
    // A flat row ends in v1.38's count pill (A308); a grouped row in the quiet count of the groups look.
    grouped ? meta(entry?.count) : badge(entry?.count),
  ]);
}

function draw(nodes: Node[]): VNode[] {
  return nodes.map((node) => {
    if (node.kind === "caption") {
      const { caption, divider } = node.entry as J3SidebarNavCaption;
      return h("div", { key: node.path, class: ["j3-sidebar-nav-caption", { "j3-sidebar-nav-caption--divider": divider }] }, caption);
    }
    if (node.kind === "item") return leaf(node.entry as J3SidebarNavItem, active.value?.path === node.path, true, node.path);
    const group = node.entry as J3SidebarNavGroup;
    const opened = isOpen(node.path);
    if (opened) drawn.add(node.path);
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
      }, drawn.has(node.path) ? draw(node.rows ?? []) : []),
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
