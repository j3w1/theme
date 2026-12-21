<script setup lang="ts">
import { computed, getCurrentInstance, h, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, reactive, ref, useId, useTemplateRef, watch, type VNode } from "vue";
import { useSelectable } from "../config";
import {
  isCaption, isGroup, itemLabel, itemValue, sidebarNavDefaults,
  type J3SidebarNavCaption, type J3SidebarNavEntry, type J3SidebarNavEvents, type J3SidebarNavGroup,
  type J3SidebarNavItem, type J3SidebarNavProps, type J3SidebarNavSlots, type J3SidebarNavValue,
} from "../metadata/sidebar-nav";
import { useSidebarScrollMemory } from "../primitives/memory";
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
const branchKey = computed(() => (active.value ? active.value.parents.join("\0") : ""));
// Flat items use the same first-match policy as grouped items so repeated destinations never mark two rows current.
const flatCurrent = computed(() => {
  if (props.groups || current.value == null) return -1;
  return (props.items ?? []).findIndex((item) => itemValue(item) === current.value);
});

// Open groups: what the reader opened and closed, over the defaults. The current item's branch opens, also on the
// server, so the first render and hydration agree.
const open = reactive<Record<string, boolean>>({});
const isOpen = (path: string) => open[path] ?? tree.value.defaults[path] ?? false;
const resetOpen = () => {
  for (const path of Object.keys(open)) delete open[path];
};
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

// Memory by scrollKey only (A8): on hosts with the Navigation API, keeps scroll position and open groups
// per history entry under that key. Without the Navigation API or without a scrollKey, nothing is kept.
const currentStored = (): J3SidebarNavValue | null => (current.value == null ? null : current.value);
let displayedCurrent: J3SidebarNavValue | null = currentStored();
let mounted = false;
let skipNextCurrent = false;
let navToken = 0;
let pendingPushKey: string | null = null;
let freshTraverseEntry = false;
let sawGroups = Object.keys(tree.value.defaults).length > 0;
// Kept while a restored snapshot waits for late-arriving groups (e.g. delayed async remount with groups: [] or partial groups).
let pendingRestore: Set<string> | null = null;
// Tracks the last state object we wrote or applied so the state watcher ignores self-writes and redundant mount flushes.
let ownSavedState: { groups: readonly string[]; current: J3SidebarNavValue | null; top: number } | null = null;
let lastAppliedState: { groups: readonly string[]; current: J3SidebarNavValue | null; top: number } | null = null;

// Read the stable group path from the old DOM. Vue may reassign sequential
// aria-controls IDs and disable or reorder titles during this same render.
const closingPath = ref<string | null>(null);
function rescueFocusFromClosedDisclosure() {
  const view = root.value;
  const focused = view?.ownerDocument.activeElement;
  if (!view || !focused || !view.contains(focused)) return;
  let rows = focused.closest<HTMLElement>(".j3-sidebar-nav-rows");
  while (rows && view.contains(rows)) {
    const path = rows.dataset.groupPath;
    if (path && !isOpen(path)) closingPath.value = path;
    rows = rows.parentElement?.closest<HTMLElement>(".j3-sidebar-nav-rows") ?? null;
  }
}
watch(closingPath, path => {
  const view = root.value;
  if (!path || !view) return;
  closingPath.value = null;
  if (isOpen(path)) return;
  const rows = Array.from(view.querySelectorAll<HTMLElement>(".j3-sidebar-nav-rows"))
    .find(el => el.dataset.groupPath === path);
  const title = rows?.previousElementSibling;
  const target = title instanceof HTMLButtonElement && !title.disabled && !title.closest("[hidden]") ? title : view;
  target.focus({ preventScroll: true });
}, { flush: "post" });

function resetToFresh(clearUnbound: boolean) {
  pendingRestore = null;
  if (clearUnbound && !isBound() && own.value !== undefined) {
    skipNextCurrent = true;
    own.value = undefined;
  }
  resetOpen();
  displayedCurrent = currentStored();
  openBranch();
  rescueFocusFromClosedDisclosure();
}

const key = useAreaKey(() => props.scrollKey ?? "", () => {
  pendingPushKey = null;
  freshTraverseEntry = false;
  scrollMemory.reread();
  if (!restore(true)) {
    resetToFresh(true);
    remember();
    lastAppliedState = groupMemory.state.value;
    void nextTick(reveal);
  }
}, () => {
  if (pendingPushKey && pendingPushKey === scrollMemory.navKey()) {
    pendingPushKey = null;
    pendingRestore = null;
    displayedCurrent = currentStored();
    openBranch();
    remember();
  }
  scrollMemory.save();
});

function currentSidebar(forCurrent: J3SidebarNavValue | null = displayedCurrent, ensureActiveBranch = false) {
  const defaults = tree.value.defaults;
  // A grouped sidebar whose async groups have not loaded yet has no disclosure state to snapshot.
  if (props.groups && !Object.keys(defaults).length && !pendingRestore) return undefined;
  const groups = Object.keys(defaults).filter(isOpen);
  if (ensureActiveBranch) {
    for (const path of active.value?.parents ?? []) {
      if (!groups.includes(path)) groups.push(path);
    }
  }
  if (pendingRestore) {
    for (const path of pendingRestore) {
      if (!(path in defaults)) groups.push(path);
    }
  }
  return { groups, current: forCurrent, top: 0 };
}

function onPushEntry(navKey: string, fragment: boolean) {
  // A fragment push emits popstate after currententrychange. Commit the
  // displayed branch now and cancel the queued page-push expansion.
  if (fragment && currentStored() === displayedCurrent) {
    pendingPushKey = null;
    remember();
    return;
  }
  pendingPushKey = navKey;
  freshTraverseEntry = false;
  queueMicrotask(() => {
    void nextTick(() => {
      if (!mounted || pendingPushKey !== navKey || scrollMemory.navKey() !== navKey) return;
      pendingPushKey = null;
      pendingRestore = null;
      displayedCurrent = currentStored();
      openBranch();
      remember();
      void nextTick(reveal);
    });
  });
}

const scrollMemory = useSidebarScrollMemory(key, root, (ensureActiveBranch) => currentSidebar(displayedCurrent, ensureActiveBranch), onPushEntry);
const groupMemory = scrollMemory.sidebar;

function applyPendingRestore() {
  if (!pendingRestore) return;
  for (const path of Object.keys(tree.value.defaults)) {
    if (!(path in open)) open[path] = pendingRestore.has(path);
  }
  rescueFocusFromClosedDisclosure();
}

function remember() {
  if (!mounted || !key() || key() !== props.scrollKey) return;
  displayedCurrent = currentStored();
  const snap = currentSidebar(displayedCurrent);
  if (!snap) return;
  groupMemory.save(snap);
  ownSavedState = groupMemory.state.value;
  lastAppliedState = ownSavedState;
}

/**
 * Applies a stored history snapshot for this entry when valid, returning whether one applied.
 * In controlled mode, the stored current (preserving string vs number type, and allowing null) must match the bound
 * model. In uncontrolled mode, a snapshot coming from history restores both the saved current item and disclosures.
 */
function restore(fromHistory: boolean): boolean {
  if (!key() || !groupMemory.stored.value) return false;
  const saved = groupMemory.state.value;
  if (isBound()) {
    if (saved.current !== currentStored()) return false;
  } else if (fromHistory) {
    const next = saved.current ?? undefined;
    if (own.value !== next) {
      skipNextCurrent = true;
      own.value = next;
    }
  } else if (saved.current !== currentStored()) {
    return false;
  }
  resetOpen();
  const savedSet = new Set(saved.groups);
  const paths = Object.keys(tree.value.defaults);
  for (const path of paths) open[path] = savedSet.has(path);
  pendingRestore = savedSet;
  displayedCurrent = currentStored();
  lastAppliedState = saved;
  rescueFocusFromClosedDisclosure();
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
  if (!restore(true)) {
    pendingRestore = null;
    displayedCurrent = currentStored();
    openBranch();
    void nextTick(reveal);
    remember();
    lastAppliedState = groupMemory.state.value;
  }
});
onBeforeUnmount(() => {
  mounted = false;
  pendingPushKey = null;
});
// Back, Forward, a reload or a new key read the entry's record again.
watch(() => groupMemory.state.value, (next) => {
  if (next === ownSavedState || next === lastAppliedState || !key()) return;
  pendingPushKey = null;
  if (!restore(true)) {
    const noSnapshot = !groupMemory.stored.value;
    freshTraverseEntry = noSnapshot;
    resetToFresh(noSnapshot);
    lastAppliedState = next;
    if (noSnapshot) void nextTick(reveal);
  } else {
    freshTraverseEntry = false;
  }
});
// Late-arriving groups inherit restored disclosure intent or establish the first loaded snapshot once groups arrive.
watch(tree, (next, previous) => {
  const loaded = Object.keys(tree.value.defaults).length > 0;
  if (pendingRestore) {
    applyPendingRestore();
  } else if (!sawGroups && loaded && currentStored() === displayedCurrent) {
    openBranch();
    remember();
    void nextTick(reveal);
  } else if (currentStored() === displayedCurrent && !pendingPushKey
    && Object.keys(next.defaults).some(path => !(path in previous.defaults))) {
    // A partial first load is not a decision to collapse newly arriving groups.
    remember();
  }
  sawGroups = loaded;
});
watch([current, branchKey], ([nextCurrent, nextBranch], [prevCurrent, prevBranch]) => {
  if (skipNextCurrent) {
    skipNextCurrent = false;
    return;
  }
  if (nextCurrent !== prevCurrent) {
    pendingPushKey = null;
    // Reconcile the entry's history snapshot with the updated model before opening, revealing or writing:
    // on Back/Forward the router may update modelValue after popstate.
    if (isBound() && key()) {
      groupMemory.read();
      if (restore(false)) {
        freshTraverseEntry = false;
        return;
      }
    }
    pendingRestore = null;
    if (freshTraverseEntry) {
      freshTraverseEntry = false;
      resetOpen();
    }
    displayedCurrent = currentStored();
    openBranch();
    rescueFocusFromClosedDisclosure();
    remember();
    void nextTick(reveal);
  } else if (nextBranch !== prevBranch) {
    if (pendingRestore) {
      applyPendingRestore();
      return;
    }
    // Open only when the active item's branch actually changed (e.g. newly available data), not on an equal rerender.
    openBranch();
    remember();
    void nextTick(reveal);
  }
});

function toggle(path: string, button: HTMLElement) {
  pendingPushKey = null;
  freshTraverseEntry = false;
  const next = !isOpen(path);
  // Collapsing keeps focus on the title, so it never stays on a row that is now hidden.
  if (!next) button.focus({ preventScroll: true });
  if (pendingRestore) {
    if (next) pendingRestore.add(path);
    else pendingRestore.delete(path);
  }
  open[path] = next;
  remember();
}

function choose(item: J3SidebarNavItem) {
  const value = itemValue(item);
  if (!isBound()) {
    skipNextCurrent = false;
    own.value = value;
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
      // Keep the source entry's snapshot intact until a guarded/async router navigation commits, and reconcile
      // with the committed destination and route-derived model so a guarded redirect never overwrites them.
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
        "data-group-path": node.path,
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
    tabindex="-1"
    v-j3-scroll
    :class="['j3-sidebar-nav', { 'j3-sidebar-nav--groups': groups }]"
    data-j3-cmp="J3SidebarNav"
    :data-j3-selectable="String(selectable)"
    :aria-label="label || 'Pages'"
  >
    <Rows />
  </nav>
</template>
