<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  ref,
  useAttrs,
  useId,
  useTemplateRef,
  watch,
} from "vue";
import { useSelectable } from "../config";
import {
  buildFrozenCommandOrder,
  commandLabel,
  commandOption,
  commandPaletteDefaults,
  commandScope,
  countResultsLabel,
  filterCommandItems,
  resolveCommandShortcut,
  resolveCreateLabel,
  type J3CommandPaletteEvents,
  type J3CommandPaletteProps,
  type J3CommandPaletteSlots,
} from "../metadata/command-palette";
import { matchRuns } from "../metadata/display";
import { textOf } from "../metadata/text";
import { returnFocus } from "../primitives/interaction";
import { lockModalScroll, unlockModalScroll, useBackdropPress } from "../primitives/modal";
import J3Icon from "./J3Icon.vue";
import J3Kbd from "./J3Kbd.vue";
import J3ScrollArea from "./J3ScrollArea.vue";

export type {
  J3CommandPaletteEvents,
  J3CommandPaletteItem,
  J3CommandPaletteOption,
  J3CommandPaletteProps,
  J3CommandPaletteScope,
  J3CommandPaletteSlots,
} from "../metadata/command-palette";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<J3CommandPaletteProps>(), commandPaletteDefaults);
const emit = defineEmits<J3CommandPaletteEvents>();
defineSlots<J3CommandPaletteSlots>();

const attrs = useAttrs();
const selectable = useSelectable("content", () => props.selectable);
const specimen = inject<boolean>("j3-specimen", false);

const titleId = useId();
const inputId = useId();
const listId = useId();

const surface = useTemplateRef<HTMLElement>("surface");
const inputEl = useTemplateRef<HTMLInputElement>("inputEl");
const backdrop = useBackdropPress(surface);

const query = ref("");
const active = ref(0);
const activeScopes = ref<string[]>([]);
const frozenOrder = ref<ReadonlyMap<string, number> | undefined>(undefined);
const scopeAnnouncement = ref("");
const coarsePointer = ref(false);
const bodyUnderflow = ref(false);

const warnedShortcuts = new WeakSet<object>();
let previousFocus: HTMLElement | null = null;
let pointerQuery: MediaQueryList | null = null;
let cleanupViewport: (() => void) | null = null;
// Set while the palette holds the page still, so also while it is shown.
let unlockPage: (() => void) | null = null;

const resolvedTitle = computed(() => props.title || "Commands");
const scopeList = computed(() => props.scopes ?? []);
const digitShortcutsActive = computed(() => Boolean(props.digitShortcuts));
const preserveGroups = computed(() => coarsePointer.value && props.title === "Search docs");
const results = computed(() =>
  filterCommandItems(props.items ?? [], query.value, {
    preserveGroups: preserveGroups.value,
    activeScopes: activeScopes.value,
    scopes: scopeList.value,
    frozenOrder: frozenOrder.value,
  }),
);
const createText = computed(() => (!results.value.length ? resolveCreateLabel(props.createLabel, query.value) : null));
const formattedCount = computed(() => textOf(results.value.length));
const countAriaLabel = computed(() => countResultsLabel(results.value.length, formattedCount.value));
const activeDescendant = computed(() =>
  results.value.length ? `${listId}-o${active.value}` : createText.value ? `${listId}-create` : undefined,
);

const rows = computed(() => {
  const list = results.value;
  const counts = new Map<string, number>();
  const resolvedGroup = (item: (typeof list)[number]): string | undefined => {
    const opt = commandOption(item);
    return opt?.group ?? (!query.value.trim() && opt?.needsYou ? "Needs you" : undefined);
  };
  for (const item of list) {
    const group = resolvedGroup(item);
    if (group) counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  return list.map((item, index) => {
    const opt = commandOption(item);
    const group = resolvedGroup(item);
    const prevGroup = index > 0 ? resolvedGroup(list[index - 1]!) : undefined;
    const showGroup = Boolean(group && (index === 0 || prevGroup !== group));
    const groupCount = group ? textOf(counts.get(group) ?? 0) : "";
    const labelText = commandLabel(item);
    const detailsText = opt?.details ?? "";
    const labelRuns = matchRuns(labelText, query.value);
    const detailsRuns = detailsText ? matchRuns(detailsText, query.value) : [];
    const hasMatch = labelRuns.some((r) => r.marked) || detailsRuns.some((r) => r.marked);
    const explicitShortcut = resolveCommandShortcut(item, warnedShortcuts);
    const shortcuts =
      explicitShortcut ?? (digitShortcutsActive.value && index < 6 ? ["Ctrl", String(index + 1)] : null);
    return {
      item,
      index,
      optionId: `${listId}-o${index}`,
      showGroup,
      group: group ?? "",
      groupCount,
      icon: opt?.icon,
      labelText,
      labelRuns,
      detailsText,
      detailsRuns,
      hasMatch,
      shortcuts,
    };
  });
});
const hasRowIcon = computed(() => rows.value.some((row) => Boolean(row.icon)));

watch(() => results.value.length, (len) => {
  if (active.value >= len) active.value = Math.max(0, len - 1);
});

function close(): void {
  if (props.open) emit("update:open", false);
}

function hideDialog(): void {
  cleanupViewport?.();
  cleanupViewport = null;
  unlockPage?.();
  unlockPage = null;
  const el = surface.value as HTMLDialogElement | null;
  if (el && el.open) {
    if (typeof el.close === "function") el.close();
    else el.removeAttribute("open");
  }
  if (previousFocus) {
    const target = previousFocus;
    previousFocus = null;
    returnFocus(target);
  }
}

function bindPhoneViewport(el: HTMLElement): void {
  cleanupViewport?.();
  if (typeof window === "undefined") return;
  const view = window.visualViewport;
  const update = () => {
    if (view && view.scale > 1.02) return;
    const height = Math.round(view?.height ?? window.innerHeight);
    el.style.setProperty("--_j3-view-height", `${height}px`);
    el.style.setProperty("--_j3-view-top", `${view?.offsetTop ?? 0}px`);
  };
  update();
  window.addEventListener("resize", update);
  view?.addEventListener("resize", update);
  view?.addEventListener("scroll", update);
  cleanupViewport = () => {
    window.removeEventListener("resize", update);
    view?.removeEventListener("resize", update);
    view?.removeEventListener("scroll", update);
  };
}

async function showDialog(): Promise<void> {
  previousFocus = typeof document !== "undefined" ? (document.activeElement as HTMLElement | null) : null;
  await nextTick();
  const el = surface.value as HTMLDialogElement | null;
  if (!props.open || !el?.isConnected) return;
  if (!el.open) {
    if (typeof el.showModal === "function") el.showModal();
    else el.setAttribute("open", "");
  }
  const doc = el.ownerDocument;
  lockModalScroll(doc, el);
  unlockPage = () => unlockModalScroll(doc, el);
  bindPhoneViewport(el);
  inputEl.value?.focus();
}

watch(
  () => props.open,
  (yes) => {
    if (yes) {
      query.value = "";
      active.value = 0;
      activeScopes.value = [];
      scopeAnnouncement.value = "";
      frozenOrder.value = buildFrozenCommandOrder(props.items ?? []);
    } else {
      activeScopes.value = [];
      frozenOrder.value = undefined;
      scopeAnnouncement.value = "";
    }
    if (specimen) return;
    if (yes) void showDialog();
    else hideDialog();
  },
  { immediate: true, flush: "post" },
);

// A page kept by KeepAlive takes its open palette along, so the page shown next must scroll and keep its own focus.
onDeactivated(() => {
  previousFocus = null;
  hideDialog();
});
onActivated(() => {
  if (props.open && !specimen) void showDialog();
});

function updateCoarse(): void {
  coarsePointer.value = Boolean(pointerQuery?.matches);
}

onMounted(() => {
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    pointerQuery = window.matchMedia("(pointer: coarse)");
    updateCoarse();
    pointerQuery.addEventListener?.("change", updateCoarse);
  }
});

onBeforeUnmount(() => {
  pointerQuery?.removeEventListener?.("change", updateCoarse);
  hideDialog();
});

function scrollActiveIntoView(index: number): void {
  void nextTick(() => {
    const el = surface.value?.ownerDocument.getElementById(`${listId}-o${index}`);
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ block: "nearest" });
    }
  });
}

function move(index: number): void {
  active.value = index;
  scrollActiveIntoView(index);
}

function pick(index: number): void {
  const chosen = results.value[index];
  if (chosen == null) return;
  emit("update:open", false);
  emit("select", chosen);
}

function triggerCreate(): void {
  const trimmed = query.value.trim();
  if (!trimmed || !createText.value) return;
  emit("update:open", false);
  emit("create", trimmed);
}

function scopeLabelFor(id: string): string {
  return scopeList.value.find((s) => s.id === id)?.label ?? id;
}

function toggleScope(id: string): void {
  const idx = activeScopes.value.indexOf(id);
  if (idx >= 0) {
    activeScopes.value = activeScopes.value.filter((s) => s !== id);
    scopeAnnouncement.value = `Scope ${scopeLabelFor(id)} removed`;
  } else {
    activeScopes.value = [...activeScopes.value, id];
    scopeAnnouncement.value = `Scope narrowed to ${scopeLabelFor(id)}`;
  }
  active.value = 0;
  scrollActiveIntoView(0);
  inputEl.value?.focus();
}

function applyTabScope(): boolean {
  const list = scopeList.value;
  if (!list.length) return false;
  const trimmed = query.value.trim().toLowerCase();
  if (trimmed) {
    const matched = list.find(
      (s) =>
        !activeScopes.value.includes(s.id) &&
        (s.label.toLowerCase().startsWith(trimmed) || s.id.toLowerCase().startsWith(trimmed)),
    );
    if (matched) {
      activeScopes.value = [...activeScopes.value, matched.id];
      query.value = "";
      active.value = 0;
      scopeAnnouncement.value = `Scope narrowed to ${matched.label}`;
      scrollActiveIntoView(0);
      return true;
    }
    return false;
  }
  if (!activeScopes.value.length) {
    const activeItem = results.value[active.value];
    const itemScope = activeItem ? commandScope(activeItem)?.toLowerCase() : undefined;
    const target =
      list.find((s) => itemScope && (s.id.toLowerCase() === itemScope || s.label.toLowerCase() === itemScope)) ??
      list[0]!;
    activeScopes.value = [target.id];
    active.value = 0;
    scopeAnnouncement.value = `Scope narrowed to ${target.label}`;
    scrollActiveIntoView(0);
    return true;
  }
  if (activeScopes.value.length === 1) {
    const curIdx = list.findIndex((s) => s.id === activeScopes.value[0]);
    if (curIdx >= 0 && curIdx + 1 < list.length) {
      const nextScope = list[curIdx + 1]!;
      activeScopes.value = [nextScope.id];
      active.value = 0;
      scopeAnnouncement.value = `Scope narrowed to ${nextScope.label}`;
      scrollActiveIntoView(0);
      return true;
    }
    activeScopes.value = [];
    active.value = 0;
    scopeAnnouncement.value = "All scopes";
    scrollActiveIntoView(0);
    return true;
  }
  return false;
}

function onInput(event: Event): void {
  query.value = (event.target as HTMLInputElement).value;
  active.value = 0;
  scrollActiveIntoView(0);
}

function clearQuery(): void {
  query.value = "";
  active.value = 0;
  scrollActiveIntoView(0);
  inputEl.value?.focus();
}

function onInputKeydown(event: KeyboardEvent): void {
  if (event.isComposing) return;
  if (event.key === "Tab" && !event.shiftKey && scopeList.value.length > 0) {
    if (applyTabScope()) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
  }
  if (event.key === "Backspace" && query.value === "" && activeScopes.value.length > 0) {
    const removed = activeScopes.value[activeScopes.value.length - 1]!;
    activeScopes.value = activeScopes.value.slice(0, -1);
    active.value = 0;
    scopeAnnouncement.value = `Scope ${scopeLabelFor(removed)} removed`;
    event.preventDefault();
    return;
  }
  if (
    digitShortcutsActive.value &&
    event.ctrlKey &&
    !event.altKey &&
    !event.metaKey &&
    !event.shiftKey &&
    /^[1-6]$/.test(event.key)
  ) {
    const idx = Number(event.key) - 1;
    if (idx < results.value.length) {
      event.preventDefault();
      pick(idx);
      return;
    }
  }
  if (event.key === "Enter") {
    event.preventDefault();
    if (results.value.length) pick(active.value);
    else if (createText.value) triggerCreate();
    return;
  }
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    const count = results.value.length;
    if (!count) return;
    event.preventDefault();
    event.stopPropagation();
    const delta = event.key === "ArrowDown" ? 1 : -1;
    move((active.value + delta + count) % count);
  }
}

function onDialogKeydown(event: KeyboardEvent): void {
  if (specimen || event.isComposing) return;
  if (event.key === "Escape" && !event.defaultPrevented) {
    event.preventDefault();
    close();
    return;
  }
  if (event.key !== "Tab" || !surface.value) return;
  const controls = [
    ...surface.value.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), a[href], [tabindex="0"]',
    ),
  ].filter((node) => node.tabIndex >= 0 && node.getClientRects().length > 0);
  if (!controls.length) return;
  const first = controls[0]!;
  const last = controls[controls.length - 1]!;
  const doc = surface.value.ownerDocument;
  if (doc.activeElement === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

function onBackdropClick(event: MouseEvent): void {
  if (backdrop.isBackdropClick(event) && !specimen) close();
}

// The browser can close a dialog itself (a second Back press on Android): the page must not stay locked.
function onNativeClose(): void {
  if (!unlockPage || (surface.value as HTMLDialogElement | null)?.open) return;
  hideDialog();
  close();
}

function onCancel(event: Event): void {
  event.preventDefault();
  close();
}

function onBodyScroll(event: Event): void {
  const target = event.target as HTMLElement | null;
  if (
    !target ||
    !target.classList.contains("j3-scroll-area-viewport") ||
    !target.parentElement?.classList.contains("j3-command-palette-body")
  ) {
    return;
  }
  bodyUnderflow.value = target.scrollHeight - target.clientHeight - target.scrollTop > 1;
}
</script>

<template>
  <component
    :is="specimen ? 'section' : 'dialog'"
    v-bind="attrs"
    ref="surface"
    data-j3-cmp="J3CommandPalette"
    :aria-labelledby="titleId"
    :aria-modal="specimen ? undefined : 'true'"
    :class="['j3-command-palette', { 'j3-command-palette--inline': specimen }]"
    :data-j3-selectable="String(selectable)"
    @cancel="onCancel"
    @close="onNativeClose"
    @pointerdown="backdrop.onPointerdown"
    @click="onBackdropClick"
    @keydown="onDialogKeydown"
  >
    <div v-if="open" class="j3-command-palette-content" @scroll.capture="onBodyScroll">
      <header class="j3-command-palette-header">
        <h3 :id="titleId" class="j3-command-palette-title">{{ resolvedTitle }}</h3>
        <button
          type="button"
          class="j3-command-palette-close"
          aria-label="Close dialog"
          @click="close"
        >
          <J3Icon name="close" :size="18" />
        </button>
      </header>
      <J3ScrollArea
        :class="['j3-command-palette-body', { 'j3-command-palette-body--underflow': bodyUnderflow }]"
        :label="resolvedTitle"
        :selectable="selectable"
      >
        <div class="j3-command-palette-field" :data-j3-selectable="String(selectable)">
          <label :for="inputId" class="j3-command-palette-sr">{{ resolvedTitle }}</label>
          <div class="j3-command-palette-input-box">
            <J3Icon name="search" :size="14" class="j3-command-palette-search-icon" />
            <input
              :id="inputId"
              ref="inputEl"
              class="j3-command-palette-input"
              :value="query"
              placeholder="Search by name or task"
              role="combobox"
              aria-expanded="true"
              aria-autocomplete="list"
              :aria-controls="listId"
              :aria-activedescendant="activeDescendant"
              inputmode="search"
              enterkeyhint="search"
              @input="onInput"
              @keydown="onInputKeydown"
            />
            <span class="j3-command-palette-count" :aria-label="countAriaLabel">{{ formattedCount }}</span>
            <button
              v-if="query"
              type="button"
              class="j3-command-palette-clear"
              :aria-label="`Clear ${resolvedTitle}`"
              @click="clearQuery"
            >
              <J3Icon name="close" :size="14" />
            </button>
          </div>
          <div
            v-if="scopeList.length"
            class="j3-command-palette-scopes"
            role="group"
            aria-label="Search scopes"
          >
            <button
              v-for="scope in scopeList"
              :key="scope.id"
              type="button"
              class="j3-command-palette-scope"
              :aria-pressed="activeScopes.includes(scope.id) ? 'true' : 'false'"
              @click="toggleScope(scope.id)"
            >
              <J3Icon v-if="scope.icon" :name="scope.icon" :size="12" class="j3-command-palette-scope-icon" />
              <span>{{ scope.label }}</span>
              <J3Icon
                v-if="activeScopes.includes(scope.id)"
                name="close"
                :size="12"
                class="j3-command-palette-scope-remove"
              />
            </button>
          </div>
          <span
            v-if="scopeList.length"
            class="j3-command-palette-sr"
            aria-live="polite"
            aria-atomic="true"
          >{{ scopeAnnouncement }}</span>
        </div>
        <J3ScrollArea class="j3-command-palette-scroll" label="Search results" :selectable="selectable">
          <div
            :id="listId"
            role="listbox"
            aria-label="Results"
            class="j3-command-palette-results"
          >
            <template v-for="row in rows" :key="row.optionId">
              <div
                v-if="row.showGroup"
                role="presentation"
                class="j3-command-palette-group"
              >{{ row.group }}<small>{{ row.groupCount }}</small></div>
              <div
                :id="row.optionId"
                role="option"
                :aria-label="row.labelText"
                :aria-selected="active === row.index ? 'true' : 'false'"
                class="j3-command-palette-option"
                @pointermove="active = row.index"
                @click="pick(row.index)"
              >
                <span v-if="hasRowIcon" class="j3-command-palette-tick" aria-hidden="true">
                  <J3Icon v-if="row.icon" :name="row.icon" :size="14" />
                </span>
                <slot name="item" :item="row.item">
                  <span :class="['j3-command-palette-text', { 'j3-command-palette-text--matched': row.hasMatch }]">
                    <span class="j3-command-palette-label">
                      <template v-for="(run, ri) in row.labelRuns" :key="ri">
                        <mark v-if="run.marked" class="j3-match j3-command-palette-mark">{{ run.text }}</mark>
                        <template v-else>{{ run.text }}</template>
                      </template>
                    </span>
                    <small v-if="row.detailsText" class="j3-command-palette-details">
                      <template v-for="(run, di) in row.detailsRuns" :key="di">
                        <mark v-if="run.marked" class="j3-match j3-command-palette-mark">{{ run.text }}</mark>
                        <template v-else>{{ run.text }}</template>
                      </template>
                    </small>
                  </span>
                  <span v-if="row.shortcuts" class="j3-command-palette-option-keys">
                    <J3Kbd v-for="(k, ki) in row.shortcuts" :key="ki" :selectable="false">{{ k }}</J3Kbd>
                  </span>
                </slot>
              </div>
            </template>
            <div
              v-if="createText"
              :id="`${listId}-create`"
              role="option"
              :aria-label="createText"
              aria-selected="true"
              class="j3-command-palette-option j3-command-palette-option--create"
              @click="triggerCreate"
            >
              <span class="j3-command-palette-tick" aria-hidden="true">
                <J3Icon name="plus" :size="14" />
              </span>
              <span class="j3-command-palette-text">
                <span class="j3-command-palette-label">{{ createText }}</span>
              </span>
            </div>
          </div>
        </J3ScrollArea>
        <p v-if="!results.length && !createText" role="status" class="j3-command-palette-empty">
          No matches. Try a shorter search.
        </p>
      </J3ScrollArea>
      <footer class="j3-command-palette-footer">
        <div class="j3-command-palette-keys">
          <J3Kbd variant="quiet">↑</J3Kbd>
          <J3Kbd variant="quiet">↓</J3Kbd>
          Move
          <template v-if="scopeList.length">
            <J3Kbd variant="quiet">Tab</J3Kbd>
            Scope
          </template>
          <J3Kbd variant="quiet">Enter</J3Kbd>
          Open
          <J3Kbd variant="quiet">Esc</J3Kbd>
          Close
        </div>
      </footer>
    </div>
  </component>
</template>
