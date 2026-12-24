<script setup lang="ts">
import { computed, defineComponent, inject, nextTick, onMounted, onUnmounted, provide, ref, useId, useSlots, useTemplateRef, warn, watch } from "vue";
import { selectionKey, useJ3Config, useSelectable } from "../config";
import { provideField } from "../primitives/field";
import { embeddedScroll } from "../primitives/scroll-bar";
import { headOf, popupAnchorKey, popupOwnScrollKey, popupPlacementAnchorKey } from "../primitives/popup";
import { EXTERNAL_LINK_SUFFIX, externalLinkArrow } from "../primitives/external-link";
import { linkAttrs, type J3LinkAttrs } from "../primitives/url";
import J3Button from "./J3Button.vue";
import J3Icon from "./J3Icon.vue";
import J3Kbd from "./J3Kbd.vue";
import J3Match from "./J3Match.vue";
import J3Popover from "./J3Popover.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import J3SearchField from "./J3SearchField.vue";
import { matches } from "../metadata/display";
import {
  isMenuDivider, menuDefaults, normalizeMenuItem,
  type J3MenuEvents, type J3MenuItem, type J3MenuProps, type J3MenuSlots,
} from "../metadata/menu";

export type { J3MenuDivider, J3MenuEntry, J3MenuItem, J3MenuProps } from "../metadata/menu";

const props = withDefaults(defineProps<J3MenuProps>(), menuDefaults);
const emit = defineEmits<J3MenuEvents>();
defineSlots<J3MenuSlots>();

const config = useJ3Config();
const selectable = useSelectable("chrome", () => props.selectable);
const parentEmbedded = inject(embeddedScroll, false);
const parentSelection = inject(selectionKey, null);
// Internal hook (A130): let a framed composite owner (such as J3SplitButton) name its outer placement box
// while resolveMenuTrigger keeps returning the focusable menu trigger button.
const parentPlacementAnchor = inject(popupPlacementAnchorKey, null);
// Menu-owned scrolling uses the roving menuitem as its single sequential Tab stop and inherits the menu's selection setting.
provide(embeddedScroll, true);
provide(selectionKey, selectable);
provide(popupAnchorKey, resolveMenuTrigger);
provide(popupOwnScrollKey, true);
provide(popupPlacementAnchorKey, parentPlacementAnchor);
// Isolate custom trigger slot descendants from J3Menu's embedded-scroll, chrome-default, and opener-anchor scopes.
const TriggerSlotScope = defineComponent({
  setup(_, { slots: inner }) {
    provide(embeddedScroll, parentEmbedded);
    provide(selectionKey, computed(() => props.selectable ?? parentSelection?.value));
    provide(popupAnchorKey, null);
    provide(popupPlacementAnchorKey, null);
    return () => inner.default?.();
  },
});
// Isolate menu panel and #item slot descendants from J3Menu's opener-anchor and A130 placement-anchor scopes,
// so any J3Popover or J3Menu nested inside the panel keeps its own opener geometry and framing.
const PanelContentScope = defineComponent({
  setup(_, { slots: inner }) {
    provideField(null);
    provide(popupAnchorKey, null);
    provide(popupPlacementAnchorKey, null);
    return () => inner.default?.();
  },
});

const slots = useSlots();
const menuId = useId();
const root = useTemplateRef<HTMLElement>("root");
const body = useTemplateRef<HTMLElement>("body");
const list = useTemplateRef<HTMLElement>("list");

const specimen = inject<boolean>("j3-specimen", false);
// Unset open leaves the state here; a bound open (v-model:open) owns it, matching J3Popover.
const own = ref(false);
const isOpen = computed(() => !props.disabled && (props.open ?? own.value));
const coarse = ref(false);
const query = ref("");
// A145: v1.38 shows the 42 px filter bar when searchable or on live coarse-pointer sheets with >= 5 entries.
const showFilter = computed(() => Boolean(props.searchable) || (coarse.value && props.items.length >= 5));
const hasQuery = computed(() => showFilter.value && query.value.trim().length > 0);

type MenuRow =
  | { kind: "divider"; key: string }
  | { kind: "item"; key: string; item: J3MenuItem; enabledIndex: number; link: J3LinkAttrs | null };

const rows = computed<MenuRow[]>(() => {
  // Count duplicates in the original list so a filtered row keeps its slot state.
  const seen = new Map<string, number>();
  const all = props.items.map((entry, index): MenuRow => {
    if (isMenuDivider(entry)) return { kind: "divider", key: `d:${index}` };
    const item = normalizeMenuItem(entry);
    const rawValue = item.value ?? item.label;
    const rawTag = `${typeof rawValue}:${String(rawValue)}`;
    const count = seen.get(rawTag) ?? 0;
    seen.set(rawTag, count + 1);
    const key = `i:${count}:${rawTag}`;
    return { kind: "item", key, item, enabledIndex: -1, link: item.disabled ? null : linkAttrs(item.href) };
  });
  let visible = all;
  if (hasQuery.value) {
    const matching = (fuzzy: boolean) => all.filter(row => row.kind === "item" && matches(row.item.label, query.value, fuzzy));
    visible = matching(false);
    if (!visible.length) visible = matching(true);
  }
  let index = 0;
  for (const row of visible) {
    if (row.kind === "item" && !row.item.disabled) row.enabledIndex = index++;
  }
  return visible;
});
const controls = computed(() => rows.value.length ? menuId : undefined);

const enabledRows = computed(() => rows.value.filter((row): row is Extract<MenuRow, { kind: "item" }> => row.kind === "item" && row.enabledIndex >= 0));
const hasLead = computed(() => rows.value.some(row => row.kind === "item" && Boolean(row.item.checked || row.item.icon)));

function defaultCursor(): number {
  const checked = enabledRows.value.findIndex(row => Boolean(row.item.checked));
  return checked >= 0 ? checked : 0;
}

const cursor = ref(defaultCursor());
const activeKey = ref<string | null>(enabledRows.value[cursor.value]?.key ?? null);
// Set when ArrowDown / ArrowUp opens the menu, so opening keeps the requested end instead of resetting.
let pendingCursor: number | null = null;

function setCursor(index: number) {
  const enabled = enabledRows.value;
  if (!enabled.length) {
    cursor.value = 0;
    activeKey.value = null;
    return;
  }
  const clamped = Math.max(0, Math.min(index, enabled.length - 1));
  cursor.value = clamped;
  activeKey.value = enabled[clamped].key;
}

function panelEl(): HTMLElement | null {
  return (body.value ?? list.value)?.closest<HTMLElement>(".j3-popover-panel") ?? null;
}

function activeElementOf(node: HTMLElement | null | undefined): Element | null {
  if (!node) return typeof document !== "undefined" ? document.activeElement : null;
  const rootNode = node.getRootNode() as Document | ShadowRoot;
  return "activeElement" in rootNode ? rootNode.activeElement : node.ownerDocument.activeElement;
}

function isFocusLost(node: HTMLElement): boolean {
  const rootNode = node.getRootNode() as Document | ShadowRoot;
  const doc = node.ownerDocument;
  if ("host" in rootNode && rootNode.activeElement) return false;
  const docActive = doc.activeElement;
  if (!docActive || docActive === doc.body || docActive === doc.documentElement) return true;
  let current: Document | ShadowRoot = rootNode;
  while ("host" in current) {
    if (docActive === current.host) return true;
    current = current.host.getRootNode() as Document | ShadowRoot;
  }
  return false;
}

function resolveMenuTrigger(triggerBox: HTMLElement | null): HTMLElement | null {
  const popupEl = triggerBox?.closest<HTMLElement>(".j3-popover");
  if (!popupEl || !triggerBox) return null;
  const own = (el: HTMLElement | null) => (el && el.closest(".j3-popover") === popupEl ? el : null);
  for (const candidate of triggerBox.querySelectorAll<HTMLElement>('[aria-haspopup="menu"]')) {
    if (own(candidate)) return candidate;
  }
  for (const candidate of triggerBox.querySelectorAll<HTMLElement>("button, input, a, [tabindex]")) {
    if (own(candidate)) return candidate;
  }
  return own(headOf(triggerBox));
}

function menuTriggerEl(): HTMLElement | null {
  const triggerBox = root.value?.querySelector<HTMLElement>(":scope > .j3-menu-popup > .j3-popover-trigger") ?? null;
  return resolveMenuTrigger(triggerBox);
}

function enabledElements(): HTMLElement[] {
  return Array.from(list.value?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled, [aria-disabled="true"])') ?? []);
}

function revealItem(target: HTMLElement | null | undefined) {
  if (!target) return;
  const viewport = target.closest<HTMLElement>(".j3-scroll-area-viewport");
  if (!viewport) return;
  const viewHeight = viewport.clientHeight;
  if (!viewHeight) return;
  let top: number;
  let height: number;
  if (target.offsetHeight > 0) {
    top = target.offsetTop - viewport.offsetTop;
    height = target.offsetHeight;
  } else {
    const vRect = viewport.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    top = tRect.top - vRect.top + viewport.scrollTop;
    height = tRect.height;
  }
  const bottom = top + height;
  if (top < viewport.scrollTop) {
    viewport.scrollTop = Math.max(0, top);
  } else if (bottom > viewport.scrollTop + viewHeight) {
    viewport.scrollTop = bottom - viewHeight;
  }
}

function setOpen(value: boolean) {
  if (value === isOpen.value || (value && props.disabled)) return;
  if (value) {
    query.value = "";
    setCursor(pendingCursor ?? defaultCursor());
  }
  own.value = value;
  emit("update:open", value);
}

function onPopoverOpen(value: boolean) {
  setOpen(value);
}

watch(() => props.disabled, (disabled, was) => {
  if (!disabled || was || !(props.open ?? own.value)) return;
  own.value = false;
  emit("update:open", false);
});

watch(showFilter, (yes) => {
  if (!yes) query.value = "";
});

watch(query, () => {
  setCursor(0);
}, { flush: "sync" });

watch(isOpen, (open) => {
  if (!open) {
    pendingCursor = null;
    clearTabClose();
    return;
  }
  query.value = "";
  if (pendingCursor !== null) {
    setCursor(pendingCursor);
  } else if (props.open !== undefined) {
    setCursor(defaultCursor());
  }
});

watch(rows, () => {
  const panel = panelEl();
  const active = activeElementOf(list.value ?? panel);
  const hadFocus = Boolean(isOpen.value && active && (list.value?.contains(active) || (panel && active === panel)));
  const prevCursor = cursor.value;
  const enabled = enabledRows.value;

  if (!enabled.length) {
    cursor.value = 0;
    activeKey.value = null;
  } else if (activeKey.value !== null) {
    const match = enabled.findIndex(row => row.key === activeKey.value);
    if (match >= 0) {
      cursor.value = match;
    } else {
      setCursor(Math.min(prevCursor, enabled.length - 1));
    }
  } else {
    setCursor(Math.min(prevCursor, enabled.length - 1));
  }

  if (!hadFocus) return;
  void nextTick(() => {
    if (!isOpen.value) return;
    const currentPanel = panelEl() ?? panel;
    if (!currentPanel) return;
    const now = activeElementOf(list.value ?? currentPanel);
    const lostOrInside = Boolean(now && currentPanel.contains(now)) || isFocusLost(currentPanel);
    if (!lostOrInside) return;
    const target = enabledElements()[cursor.value];
    if (target) {
      if (now !== target) target.focus({ preventScroll: true });
      revealItem(target);
    } else if (now !== currentPanel) {
      currentPanel.focus({ preventScroll: true });
    }
  });
}, { flush: "pre" });

let stopCoarse: (() => void) | undefined;

onMounted(() => {
  if (!slots.default && !props.label) {
    warn("J3Menu: the default trigger needs a label to have an accessible name. Set label, or pass a trigger in the default slot.");
  }
  if (typeof matchMedia === "function") {
    const media = matchMedia("(pointer: coarse)");
    // A specimen is never a sheet, so it gets no sheet filter either.
    const sync = () => { coarse.value = media.matches && !specimen; };
    sync();
    media.addEventListener("change", sync);
    stopCoarse = () => media.removeEventListener("change", sync);
  }
  watch([isOpen, body], ([open, bodyEl], _, cleanup) => {
    if (!open || !bodyEl) return;
    const panel = bodyEl.closest<HTMLElement>(".j3-popover-panel");
    if (panel) {
      const doc = panel.ownerDocument;
      const onDocEscape = (event: KeyboardEvent) => {
        if (event.key !== "Escape" || !isOpen.value || !lostFocusInPanel) return;
        if (isFocusLost(panel)) {
          lostFocusInPanel = false;
          // Move focus onto the menu's own panel just before useOverlay's bubble-phase Escape listener runs,
          // so useOverlay's top-layer check still decides dismissal and restores focus to the trigger.
          panel.focus({ preventScroll: true });
        }
      };
      // After an item blurred to nothing, the next focus decides (#513): in the menu (panel or trigger) it stays open, anywhere
      // else it closes. The menu's own root judges by its composedPath, which shows slotted and custom-element triggers.
      // That root never hears focus landing outside its shadow host, so each tree around it reports only that.
      const menuEl = root.value ?? panel;
      const edges = new Map<EventTarget, Element>();
      for (let edge: Element | undefined = menuEl; edge;) {
        const tree = edge.getRootNode();
        edges.set(tree, edge);
        edge = (tree as Partial<ShadowRoot>).host;
      }
      const onRootFocusin = (event: Event) => {
        const edge = edges.get(event.currentTarget!);
        if (!lostFocusInPanel || !edge) return;
        const inside = event.composedPath().includes(edge);
        if (inside && edge !== menuEl) return;
        lostFocusInPanel = false;
        if (!inside) setOpen(false);
      };
      panel.addEventListener("keydown", onPanelKeydown);
      panel.addEventListener("focusout", onPanelFocusout);
      doc.addEventListener("keydown", onDocEscape, true);
      for (const target of edges.keys()) target.addEventListener("focusin", onRootFocusin, true);
      cleanup(() => {
        lostFocusInPanel = false;
        panel.removeEventListener("keydown", onPanelKeydown);
        panel.removeEventListener("focusout", onPanelFocusout);
        doc.removeEventListener("keydown", onDocEscape, true);
        for (const target of edges.keys()) target.removeEventListener("focusin", onRootFocusin, true);
      });
    }
    // The popover initially chooses the filter (desktop) or panel (touch).
    // Arrow opens and phone sheets instead start on the roving command.
    // In the docs' specimen mode the panel is a picture in the page, so it never takes focus.
    const focusCommand = !specimen && (pendingCursor !== null || coarse.value);
    pendingCursor = null;
    const listEl = list.value;
    if (!listEl) return;
    const activeTarget = listEl.querySelector<HTMLElement>('[role="menuitem"][tabindex="0"]');
    revealItem(activeTarget);
    // J3ScrollArea's useScrollMemory applies its initial scrollTop=0 in a post-flush watch created when the panel
    // mounts (after J3Menu's own watch), so re-apply revealItem on the next tick once the panel's mount settles.
    void nextTick(() => {
      if (!isOpen.value || list.value !== listEl) return;
      const command = listEl.querySelector<HTMLElement>('[role="menuitem"][tabindex="0"]');
      if (focusCommand) command?.focus({ preventScroll: true });
      revealItem(command);
    });
  }, { immediate: true, flush: "post" });
});

onUnmounted(() => {
  clearTabClose();
  stopCoarse?.();
});

function formatCount(value: number): string {
  try {
    return new Intl.NumberFormat(config.value.locale).format(value);
  } catch {
    return new Intl.NumberFormat("en").format(value);
  }
}

function focusItem(index: number) {
  const count = enabledRows.value.length;
  if (!count) return;
  const target = ((index % count) + count) % count;
  setCursor(target);
  void nextTick(() => {
    const el = enabledElements()[target];
    if (!el) return;
    el.focus({ preventScroll: true });
    revealItem(el);
  });
}

function onItemFocus(row: Extract<MenuRow, { kind: "item" }>) {
  if (row.enabledIndex < 0) return;
  cursor.value = row.enabledIndex;
  activeKey.value = row.key;
}

function onTriggerKeydown(event: KeyboardEvent) {
  if (props.disabled || isOpen.value || event.defaultPrevented) return;
  const target = event.target as HTMLElement | null;
  const trigger = menuTriggerEl();
  if (!target || !trigger || !trigger.contains(target)) return;
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  event.preventDefault();
  query.value = "";
  pendingCursor = event.key === "ArrowDown" ? 0 : Math.max(0, enabledRows.value.length - 1);
  setOpen(true);
  void nextTick(() => {
    if (!isOpen.value) pendingCursor = null;
  });
}

let tabCloseTimer: ReturnType<typeof setTimeout> | undefined;
let tabClosing = false;
let lostFocusInPanel = false;

function clearTabClose() {
  tabClosing = false;
  if (tabCloseTimer !== undefined) {
    clearTimeout(tabCloseTimer);
    tabCloseTimer = undefined;
  }
}

function onPanelFocusout(event: FocusEvent) {
  if (!isOpen.value) return;
  const panel = event.currentTarget as HTMLElement | null;
  const next = event.relatedTarget as HTMLElement | null;
  if (next && panel?.contains(next)) {
    clearTabClose();
    lostFocusInPanel = false;
    return;
  }
  const wasTab = tabClosing;
  clearTabClose();
  if (wasTab) {
    lostFocusInPanel = false;
    setOpen(false);
    return;
  }
  if (next && !root.value?.contains(next)) {
    lostFocusInPanel = false;
    setOpen(false);
    return;
  }
  // Clicks on disabled items, dividers, padding, or the scrollbar produce relatedTarget === null and keep the menu open;
  // remember that focus was lost inside the open menu so Escape still restores focus to the trigger without stealing focus on blur,
  // and so the next focus to land outside closes it.
  if (!next) {
    lostFocusInPanel = true;
  }
}

function onPanelKeydown(event: KeyboardEvent) {
  if (event.key === "Tab") {
    // Let native Tab move focus first; focusout closes the menu synchronously once focus leaves,
    // and the timer covers Tab leaving the document into browser chrome.
    clearTabClose();
    tabClosing = true;
    tabCloseTimer = setTimeout(() => {
      tabCloseTimer = undefined;
      tabClosing = false;
      if (isOpen.value) setOpen(false);
    }, 0);
    return;
  }
  if (event.target === event.currentTarget || event.target === list.value) {
    const count = enabledRows.value.length;
    if (!count) return;
    if (event.key === "ArrowDown" || event.key === "ArrowRight" || event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      event.stopPropagation();
      focusItem(cursor.value);
    } else if (event.key === "Home") {
      event.preventDefault();
      event.stopPropagation();
      focusItem(0);
    } else if (event.key === "End") {
      event.preventDefault();
      event.stopPropagation();
      focusItem(count - 1);
    }
  }
}

function onItemKeydown(event: KeyboardEvent, index: number, isLink: boolean) {
  if (isLink && event.key === " ") {
    event.preventDefault();
    (event.currentTarget as HTMLElement | null)?.click();
    return;
  }
  const count = enabledRows.value.length;
  if (!count) return;
  if (event.key === "ArrowDown" || event.key === "ArrowRight") {
    event.preventDefault();
    event.stopPropagation();
    focusItem(index + 1);
  } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
    event.preventDefault();
    event.stopPropagation();
    focusItem(index - 1);
  } else if (event.key === "Home") {
    event.preventDefault();
    event.stopPropagation();
    focusItem(0);
  } else if (event.key === "End") {
    event.preventDefault();
    event.stopPropagation();
    focusItem(count - 1);
  }
}

function onItemClick(event: MouseEvent, row: Extract<MenuRow, { kind: "item" }>, close: () => void) {
  if (row.item.disabled) {
    event.preventDefault();
    return;
  }
  emit("select", row.item);
  if (row.link) setOpen(false);
  else close();
}

function onFilterKeydown(event: KeyboardEvent) {
  if (event.isComposing || !(event.target instanceof HTMLInputElement)) return;
  const first = enabledRows.value[0];
  if (event.key === "ArrowDown" && first) {
    event.preventDefault();
    event.stopPropagation();
    focusItem(0);
  } else if (event.key === "Enter") {
    event.preventDefault();
    event.stopPropagation();
    enabledElements()[0]?.click();
  }
}

// One component for the life of the menu, so a redraw patches the arrow instead of replacing it.
const ExternalArrow = () => externalLinkArrow("j3-menu-out");

const menuLabel = computed(() => props.label || "Commands");
// Vue's strict HTML attribute types predate arbitrary data-* keys in templates.
const currentAttr: Record<string, string> = { "data-current": "true" };
</script>

<template>
  <div
    ref="root"
    class="j3-menu"
    data-j3-cmp="J3Menu"
    :data-j3-selectable="String(selectable)"
    @keydown="onTriggerKeydown"
  >
    <J3Popover
      class="j3-menu-popup"
      :label="menuLabel"
      :open="isOpen"
      :disabled="disabled"
      :selectable="selectable"
      @update:open="onPopoverOpen"
    >
      <template #trigger="{ toggle, open }">
        <TriggerSlotScope v-if="slots.default">
          <slot :toggle="toggle" :open="open" :controls="open ? controls : undefined" />
        </TriggerSlotScope>
        <J3Button
          v-else
          class="j3-menu-trigger"
          :variant="variant"
          :icon="icon"
          :disabled="disabled"
          :selectable="selectable"
          aria-haspopup="menu"
          :aria-expanded="String(open)"
          :aria-controls="open ? controls : undefined"
          @click="toggle"
        >
          <span class="j3-menu-trigger-label">{{ label }}</span>
          <svg
            class="j3-popover-chevron"
            width="8"
            height="5"
            viewBox="0 0 8 5"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          ><path d="M.75 .75 4 4.25 7.25 .75" /></svg>
        </J3Button>
      </template>
      <template #default="{ close }">
        <PanelContentScope>
          <div v-if="showFilter" class="j3-menu-search" @keydown="onFilterKeydown">
            <J3SearchField
              v-model="query"
              label="Filter options"
              :count="rows.length"
              :selectable="selectable"
              :aria-controls="controls"
              autocomplete="off"
            />
          </div>
          <J3ScrollArea :label="menuLabel">
            <div ref="body" class="j3-menu-body">
              <div
                v-if="rows.length"
                :id="menuId"
                ref="list"
                class="j3-menu-list"
                role="menu"
                :aria-label="menuLabel"
              >
                <template v-for="row in rows" :key="row.key">
                  <div v-if="row.kind === 'divider'" role="separator" class="j3-menu-divider" />
                  <component
                    v-else
                    :is="row.link ? 'a' : 'button'"
                    :type="row.link ? undefined : 'button'"
                    :href="row.link?.href"
                    :target="row.link?.external ? '_blank' : undefined"
                    :rel="row.link?.external ? 'noopener noreferrer' : undefined"
                    role="menuitem"
                    :disabled="row.item.disabled"
                    :aria-disabled="row.item.disabled ? 'true' : undefined"
                    :aria-label="hasQuery && !slots.item ? row.item.label + (row.link?.external ? EXTERNAL_LINK_SUFFIX : '') : undefined"
                    v-bind="row.item.checked ? currentAttr : undefined"
                    :aria-haspopup="row.item.submenu ? 'menu' : undefined"
                    :tabindex="row.enabledIndex === cursor ? 0 : -1"
                    :class="['j3-menu-item', { 'j3-menu-item--danger': row.item.danger, 'j3-menu-item--external': row.link?.external }]"
                    @click="onItemClick($event, row, close)"
                    @focus="onItemFocus(row)"
                    @keydown="onItemKeydown($event, row.enabledIndex, Boolean(row.link))"
                  >
                    <span v-if="hasLead" class="j3-menu-icon" aria-hidden="true">
                      <J3Icon v-if="row.item.checked" name="check" :size="14" />
                      <J3Icon v-else-if="row.item.icon" :name="row.item.icon" :size="14" />
                    </span>
                    <span class="j3-menu-label">
                      <slot name="item" :item="row.item" :disabled="Boolean(row.item.disabled)">
                        <J3Match v-if="hasQuery" :text="row.item.label" :query="query" :selectable="selectable" />
                        <template v-else>{{ row.item.label }}</template>
                      </slot>
                    </span>
                    <template v-if="row.link?.external">
                      <ExternalArrow />
                      <span class="j3-menu-sr">{{ EXTERNAL_LINK_SUFFIX }}</span>
                    </template>
                    <small v-if="typeof row.item.count === 'number' && Number.isFinite(row.item.count)" class="j3-menu-count">{{ formatCount(row.item.count) }}</small>
                    <span v-if="row.item.keys?.length" class="j3-menu-keys">
                      <J3Kbd v-for="(keyName, ki) in row.item.keys" :key="ki">{{ keyName }}</J3Kbd>
                    </span>
                    <span v-if="row.item.submenu" class="j3-menu-submenu" aria-hidden="true">
                      <J3Icon name="right" :size="12" />
                    </span>
                  </component>
                </template>
              </div>
              <span v-else class="j3-menu-empty" role="status">No matches</span>
            </div>
          </J3ScrollArea>
        </PanelContentScope>
      </template>
    </J3Popover>
  </div>
</template>
