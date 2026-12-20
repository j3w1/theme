<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, useId, useSlots, useTemplateRef, warn, watch } from "vue";
import { useJ3Config, useSelectable } from "../config";
import { linkAttrs, type J3LinkAttrs } from "../primitives/url";
import J3Button from "./J3Button.vue";
import J3Icon from "./J3Icon.vue";
import J3Kbd from "./J3Kbd.vue";
import J3Popover from "./J3Popover.vue";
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
const slots = useSlots();
const menuId = useId();
const root = useTemplateRef<HTMLElement>("root");
const list = useTemplateRef<HTMLElement>("list");

// Unset open leaves the state here; a bound open (v-model:open) owns it, matching J3Popover.
const own = ref(false);
const isOpen = computed(() => !props.disabled && (props.open ?? own.value));

type MenuRow =
  | { kind: "divider"; key: string }
  | { kind: "item"; key: string; item: J3MenuItem; enabledIndex: number; link: J3LinkAttrs | null };

const rows = computed<MenuRow[]>(() => {
  const seen = new Map<string, number>();
  let enabledIndex = 0;
  return props.items.map((entry, index): MenuRow => {
    if (isMenuDivider(entry)) return { kind: "divider", key: `divider-${index}` };
    const item = normalizeMenuItem(entry);
    const rawKey = String(item.value ?? item.label);
    const count = seen.get(rawKey) ?? 0;
    seen.set(rawKey, count + 1);
    const key = count === 0 ? rawKey : `${rawKey}#${count}`;
    const currentIndex = item.disabled ? -1 : enabledIndex++;
    const link = item.disabled ? null : linkAttrs(item.href);
    return { kind: "item", key, item, enabledIndex: currentIndex, link };
  });
});

const enabledRows = computed(() => rows.value.filter((row): row is Extract<MenuRow, { kind: "item" }> => row.kind === "item" && row.enabledIndex >= 0));
const hasLead = computed(() => rows.value.some(row => row.kind === "item" && Boolean(row.item.checked || row.item.icon)));

const cursor = ref(0);
// Set when ArrowDown / ArrowUp opens the menu, so opening keeps the requested end instead of resetting.
let pendingCursor: number | null = null;

function defaultCursor(): number {
  const checked = enabledRows.value.findIndex(row => Boolean(row.item.checked));
  return checked >= 0 ? checked : 0;
}

function setOpen(value: boolean) {
  if (value === isOpen.value || (value && props.disabled)) return;
  if (value) {
    cursor.value = pendingCursor ?? defaultCursor();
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

watch(isOpen, (open) => {
  if (!open) {
    pendingCursor = null;
    return;
  }
  if (pendingCursor !== null) {
    cursor.value = pendingCursor;
    pendingCursor = null;
  } else if (props.open !== undefined) {
    cursor.value = defaultCursor();
  }
});

watch(() => enabledRows.value.length, (count) => {
  if (count === 0) cursor.value = 0;
  else if (cursor.value >= count) cursor.value = count - 1;
});

onMounted(() => {
  if (!slots.default && !props.label) {
    warn("J3Menu: the default trigger needs a label to have an accessible name. Set label, or pass a trigger in the default slot.");
  }
});

onUnmounted(clearTabClose);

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
  cursor.value = target;
  void nextTick(() => {
    const enabled = list.value?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled, [aria-disabled="true"])');
    enabled?.[target]?.focus();
  });
}

function onTriggerKeydown(event: KeyboardEvent) {
  if (props.disabled || isOpen.value) return;
  if (list.value?.contains(event.target as Node | null)) return;
  if (event.key === "ArrowDown") {
    event.preventDefault();
    pendingCursor = 0;
    setOpen(true);
    void nextTick(() => {
      if (!isOpen.value) pendingCursor = null;
    });
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    pendingCursor = Math.max(0, enabledRows.value.length - 1);
    setOpen(true);
    void nextTick(() => {
      if (!isOpen.value) pendingCursor = null;
    });
  }
}

let tabCloseTimer: ReturnType<typeof setTimeout> | undefined;
let tabClosing = false;

function clearTabClose() {
  tabClosing = false;
  if (tabCloseTimer !== undefined) {
    clearTimeout(tabCloseTimer);
    tabCloseTimer = undefined;
  }
}

function focusTrigger() {
  root.value?.querySelector<HTMLElement>(".j3-popover-trigger button, .j3-popover-trigger a, .j3-popover-trigger [tabindex]")?.focus({ preventScroll: true });
}

function onMenuFocusout(event: FocusEvent) {
  if (!isOpen.value) return;
  const next = event.relatedTarget as HTMLElement | null;
  if (next && list.value?.contains(next)) return;
  const wasTab = tabClosing;
  clearTabClose();
  if (wasTab) {
    if (next && root.value?.contains(next) && next.classList.contains("j3-scroll-area-viewport")) {
      focusTrigger();
    }
    setOpen(false);
    return;
  }
  // Clicks on disabled items, dividers, padding, or the scrollbar produce relatedTarget === null and keep the menu open;
  // outside clicks are handled by J3Popover, while programmatic focus outside the menu closes it.
  if (next && !root.value?.contains(next)) {
    setOpen(false);
  }
}

function onItemKeydown(event: KeyboardEvent, index: number, isLink: boolean) {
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
  if (isLink && event.key === " ") {
    event.preventDefault();
    (event.currentTarget as HTMLElement | null)?.click();
    return;
  }
  const count = enabledRows.value.length;
  if (!count) return;
  if (event.key === "ArrowDown") {
    event.preventDefault();
    event.stopPropagation();
    focusItem(index + 1);
  } else if (event.key === "ArrowUp") {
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
      :label="menuLabel"
      :open="isOpen"
      :disabled="disabled"
      :selectable="selectable"
      @update:open="onPopoverOpen"
    >
      <template #trigger="{ toggle, open }">
        <slot :toggle="toggle" :open="open" :controls="open ? menuId : undefined">
          <J3Button
            :variant="variant"
            :icon="icon"
            :disabled="disabled"
            aria-haspopup="menu"
            :aria-expanded="String(open)"
            :aria-controls="open ? menuId : undefined"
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
        </slot>
      </template>
      <template #default="{ close }">
        <div
          :id="menuId"
          ref="list"
          class="j3-menu-list"
          role="menu"
          :aria-label="menuLabel"
          @focusout="onMenuFocusout"
        >
          <template v-for="row in rows" :key="row.key">
            <div v-if="row.kind === 'divider'" role="separator" class="j3-menu-divider" />
            <a
              v-else-if="row.link"
              :href="row.link.href"
              :target="row.link.target"
              :rel="row.link.rel"
              role="menuitem"
              v-bind="row.item.checked ? currentAttr : undefined"
              :aria-haspopup="row.item.submenu ? 'menu' : undefined"
              :tabindex="row.enabledIndex === cursor ? 0 : -1"
              :class="['j3-menu-item', { 'j3-menu-item--danger': row.item.danger }]"
              @click="onItemClick($event, row, close)"
              @keydown="onItemKeydown($event, row.enabledIndex, true)"
            >
              <span v-if="hasLead" class="j3-menu-icon" aria-hidden="true">
                <J3Icon v-if="row.item.checked" name="check" :size="14" />
                <J3Icon v-else-if="row.item.icon" :name="row.item.icon" :size="14" />
              </span>
              <span class="j3-menu-label">
                <slot name="item" :item="row.item" :disabled="false">{{ row.item.label }}</slot>
              </span>
              <small v-if="typeof row.item.count === 'number' && Number.isFinite(row.item.count)" class="j3-menu-count">{{ formatCount(row.item.count) }}</small>
              <span v-if="row.item.keys?.length" class="j3-menu-keys">
                <J3Kbd v-for="(keyName, ki) in row.item.keys" :key="ki">{{ keyName }}</J3Kbd>
              </span>
              <span v-if="row.item.submenu" class="j3-menu-submenu" aria-hidden="true">
                <J3Icon name="right" :size="12" />
              </span>
            </a>
            <button
              v-else
              type="button"
              role="menuitem"
              :disabled="row.item.disabled"
              :aria-disabled="row.item.disabled ? 'true' : undefined"
              v-bind="row.item.checked ? currentAttr : undefined"
              :aria-haspopup="row.item.submenu ? 'menu' : undefined"
              :tabindex="row.enabledIndex === cursor ? 0 : -1"
              :class="['j3-menu-item', { 'j3-menu-item--danger': row.item.danger }]"
              @click="onItemClick($event, row, close)"
              @keydown="onItemKeydown($event, row.enabledIndex, false)"
            >
              <span v-if="hasLead" class="j3-menu-icon" aria-hidden="true">
                <J3Icon v-if="row.item.checked" name="check" :size="14" />
                <J3Icon v-else-if="row.item.icon" :name="row.item.icon" :size="14" />
              </span>
              <span class="j3-menu-label">
                <slot name="item" :item="row.item" :disabled="Boolean(row.item.disabled)">{{ row.item.label }}</slot>
              </span>
              <small v-if="typeof row.item.count === 'number' && Number.isFinite(row.item.count)" class="j3-menu-count">{{ formatCount(row.item.count) }}</small>
              <span v-if="row.item.keys?.length" class="j3-menu-keys">
                <J3Kbd v-for="(keyName, ki) in row.item.keys" :key="ki">{{ keyName }}</J3Kbd>
              </span>
              <span v-if="row.item.submenu" class="j3-menu-submenu" aria-hidden="true">
                <J3Icon name="right" :size="12" />
              </span>
            </button>
          </template>
        </div>
      </template>
    </J3Popover>
  </div>
</template>
