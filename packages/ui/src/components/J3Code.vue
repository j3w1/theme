<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onDeactivated, onMounted, ref, shallowRef, useId, useTemplateRef, watch } from "vue";
import { useJ3Config, useSelectable } from "../config";
import {
  codeDefaults,
  type J3CodeEvents,
  type J3CodeProps,
  type J3CodeSlots,
} from "../metadata/code";
import { CODE_HIGHLIGHT_ACTIVE_KEY, getCodeHighlighterLoader } from "../primitives/code-registry";
import {
  highlightCodeLines,
  normalizeCodeLang,
  splitCodeLines,
  splitInlinePieces,
  type CodeToken,
} from "../primitives/code-highlight";
import { beginCopy, copyHold } from "../primitives/copy";
import { pushOverlayLayer } from "../primitives/interaction";
import { useHeldFocus } from "../primitives/held-focus";
import { useLiveStatus } from "../primitives/live-status";
import { numberText } from "../primitives/number";
import {
  anchorInlineCopy,
  isInlineCopyBlocked,
  placeInlinePopup,
  readMotionMs,
  type CopyAnchor,
} from "../primitives/inline-copy";
import J3Button from "./J3Button.vue";
import J3CopyButton from "./J3CopyButton.vue";
import J3ScrollArea from "./J3ScrollArea.vue";

defineOptions({ name: "J3Code", inheritAttrs: false });

export type { J3CodeEvents, J3CodeProps, J3CodeSlots, J3CodeTab } from "../metadata/code";

const props = withDefaults(defineProps<J3CodeProps>(), codeDefaults);
const emit = defineEmits<J3CodeEvents>();
defineSlots<J3CodeSlots>();

const config = useJ3Config();
const resolvedSelectable = useSelectable("content", () => props.selectable);
const { announce } = useLiveStatus();
const baseId = useId();
const tabId = (index: number) => `${baseId}-tab-${index}`;
const panelId = `${baseId}-panel`;

const host = useTemplateRef<HTMLElement>("host");
const surface = ref<HTMLElement | null>(null);
const dialogEl = ref<HTMLDialogElement | null>(null);
const rail = ref<{ view?: HTMLElement | null; measure?: () => void } | null>(null);
const popupEl = ref<HTMLElement | null>(null);
const viewportFocusable = ref(false);
const { held, hold, release } = useHeldFocus();
let viewportObserver: MutationObserver | null = null;
let observedViewport: HTMLElement | null = null;
let lastScroll = { top: 0, left: 0 };

const activeTab = ref(0);
const clampedTab = computed(() => (props.tabs?.length ? Math.min(activeTab.value, props.tabs.length - 1) : 0));
const expanded = ref(false);
const wrapped = ref(props.wrap);
const full = ref(false);

const current = computed(() => props.tabs?.[clampedTab.value]);
const source = computed(() => (props.inline ? (props.text ?? "") : (current.value?.text ?? props.text ?? "")));
const displayLanguage = computed(() => current.value?.language ?? props.language);
const grammar = computed(() =>
  normalizeCodeLang(
    props.inline
      ? (props.lang ?? props.language)
      : (current.value?.lang ?? current.value?.language ?? props.lang ?? props.language),
  ),
);
const activeHighlights = computed(() => current.value?.highlights ?? props.highlights);
const rawLines = computed(() => splitCodeLines(source.value));
const long = computed(() => rawLines.value.length > 20);
const folded = computed(() => long.value && !expanded.value && !full.value);
const foldText = computed(() => (folded.value ? `Show all ${numberText(rawLines.value.length)} lines` : "Show less"));

interface CachedHighlight {
  text: string;
  lang: string;
  lines: CodeToken[][];
}

const highlighted = shallowRef<CachedHighlight | null>(null);
const highlightActive = inject(CODE_HIGHLIGHT_ACTIVE_KEY, null);
const shouldHighlight = (): boolean => highlightActive === null || highlightActive.value;
let mounted = false;
let unmounted = false;
let highlightGeneration = 0;

async function refreshHighlight(): Promise<void> {
  const gen = ++highlightGeneration;
  highlighted.value = null;
  const text = source.value.replace(/\r\n?/g, "\n");
  const lang = grammar.value;
  if (lang === "text") return;
  const lines = await highlightCodeLines(text, lang);
  if (gen === highlightGeneration && lines) {
    highlighted.value = { text, lang, lines };
  }
}

const displayLines = computed<CodeToken[][]>(() => {
  const normalized = source.value.replace(/\r\n?/g, "\n");
  const cache = highlighted.value;
  if (cache && cache.text === normalized && cache.lang === grammar.value) {
    return cache.lines;
  }
  return rawLines.value.map((line) => (line ? [{ text: line }] : []));
});

const inlinePieces = computed(() => {
  const text = props.text ?? "";
  const normalized = text.replace(/\r\n?/g, "\n");
  const cache = highlighted.value;
  const tokens: CodeToken[] =
    cache && cache.text === normalized && cache.lang === grammar.value
      ? cache.lines.flatMap((line, idx) => (idx > 0 ? [{ text: "\n" }, ...line] : line))
      : text
        ? [{ text }]
        : [];
  return splitInlinePieces(tokens);
});

const hasBreak = computed(() => inlinePieces.value.some((part) => part.break));

// Inline copy interaction state.
const blocked = ref(false);
const pointerFocus = ref(false);
let pointerStart: [number, number] | null = null;
let parentObserver: MutationObserver | null = null;

const inlineInteractive = computed(() => props.inline && props.copyable && !blocked.value);

interface InlinePopupState {
  key: number;
  state: "success" | "error";
  text: string;
  reduced: boolean;
  anchor: CopyAnchor | null;
}

const popup = shallowRef<InlinePopupState | null>(null);
const popupTarget = shallowRef<Element | ShadowRoot | null>(null);
let popupSerial = 0;
let popupTimer: ReturnType<typeof setTimeout> | undefined;
let activeCopyRequest: AbortController | undefined;
let disconnectObservers: MutationObserver[] = [];

function dismissPopup(): void {
  clearTimeout(popupTimer);
  popupTimer = undefined;
  for (const observer of disconnectObservers) observer.disconnect();
  disconnectObservers = [];
  const el = popupEl.value;
  if (el && typeof el.hidePopover === "function") {
    try {
      if (el.matches(":popover-open")) el.hidePopover();
    } catch {
      // Ignore environments without top-layer popover support.
    }
  }
  popup.value = null;
  popupTarget.value = null;
}

function updateInlineBlocked(): void {
  const el = host.value;
  blocked.value = el ? isInlineCopyBlocked(el) : false;
}

function attachParentObserver(): void {
  parentObserver?.disconnect();
  parentObserver = null;
  const el = host.value;
  if (!props.inline || !el?.parentElement || typeof MutationObserver === "undefined") return;
  parentObserver = new MutationObserver(() => updateInlineBlocked());
  parentObserver.observe(el.parentElement, { childList: true, subtree: true });
}

function onInlinePointerDown(event: PointerEvent): void {
  pointerStart = [event.clientX, event.clientY];
  if (inlineInteractive.value) pointerFocus.value = true;
}

async function onInlineActivate(event: MouseEvent | KeyboardEvent): Promise<void> {
  const chip = host.value;
  if (!chip || !inlineInteractive.value || isInlineCopyBlocked(chip)) return;
  if (event.type === "keydown") {
    pointerFocus.value = false;
    const keyEvent = event as KeyboardEvent;
    if (keyEvent.key !== "Enter" && keyEvent.key !== " ") return;
    keyEvent.preventDefault();
    if (keyEvent.repeat) return;
  } else {
    const mouseEvent = event as MouseEvent;
    if (mouseEvent.detail > 0) {
      const moved = pointerStart && Math.hypot(mouseEvent.clientX - pointerStart[0], mouseEvent.clientY - pointerStart[1]) > 4;
      const sel = chip.ownerDocument.defaultView?.getSelection?.();
      if (moved || (sel && !sel.isCollapsed && sel.containsNode(chip, true))) return;
    }
  }

  const value = props.text ?? "";
  const anchor = anchorInlineCopy(chip, event);
  const request = beginCopy(chip);
  activeCopyRequest = request;
  request.signal.addEventListener("abort", () => {
    if (activeCopyRequest === request) activeCopyRequest = undefined;
    dismissPopup();
  }, { once: true });

  let failure: unknown;
  let ok = true;
  try {
    await navigator.clipboard.writeText(value);
  } catch (error) {
    ok = false;
    failure = error;
  }

  if (!unmounted && host.value === chip && chip.isConnected) {
    if (ok) emit("copy", value);
    else emit("error", failure);
  }

  if (request.signal.aborted || unmounted || host.value !== chip || !chip.isConnected) {
    request.abort();
    return;
  }

  announce(chip, ok ? "Copied" : "Copy failed");

  const dialog = chip.closest("dialog[open]");
  const popover = chip.closest("[popover]");
  const rootNode = chip.getRootNode();
  const shadowRoot = typeof ShadowRoot !== "undefined" && rootNode instanceof ShadowRoot ? rootNode : null;
  popupTarget.value =
    (popover?.matches(":popover-open") && popover) ||
    (dialog?.matches(":modal") && dialog) ||
    shadowRoot ||
    chip.ownerDocument.body;

  const reduced =
    config.value.motion === "reduce" ||
    Boolean(chip.closest('[data-j3-motion="reduce"]'));

  popup.value = {
    key: ++popupSerial,
    state: ok ? "success" : "error",
    text: ok ? "Copied" : "Copy failed",
    reduced,
    anchor,
  };

  await nextTick();
  const el = popupEl.value;
  if (!el || request.signal.aborted || !chip.isConnected) {
    request.abort();
    return;
  }

  if (typeof el.showPopover === "function") {
    try {
      el.showPopover();
    } catch {
      // Fall back to fixed positioning when top-layer popover API is unavailable.
    }
  }

  if (!placeInlinePopup(el, chip, anchor)) {
    request.abort();
    return;
  }

  if (typeof MutationObserver !== "undefined") {
    const observeTargets: Node[] = [];
    let currentRoot: Node = chip.getRootNode();
    while (currentRoot instanceof ShadowRoot) {
      observeTargets.push(currentRoot);
      currentRoot = currentRoot.host.getRootNode();
    }
    if (chip.ownerDocument.body) observeTargets.push(chip.ownerDocument.body);
    for (const target of observeTargets) {
      const observer = new MutationObserver(() => {
        if (!chip.isConnected) request.abort();
      });
      observer.observe(target, { subtree: true, childList: true });
      disconnectObservers.push(observer);
    }
  }

  const totalMs = copyHold(el) + 2 * readMotionMs(el, "--v5-motion-motion-fast", 100);
  popupTimer = setTimeout(() => request.abort(), totalMs);
}

function activeBlockRoot(): HTMLElement | null {
  return full.value && dialogEl.value ? dialogEl.value : surface.value;
}

function codeViewport(): HTMLElement | null {
  return rail.value?.view ?? null;
}

function onViewportScroll(): void {
  const vp = codeViewport();
  if (!vp) return;
  if (full.value && dialogEl.value && !dialogEl.value.open) return;
  lastScroll = { top: vp.scrollTop, left: vp.scrollLeft };
}

function readViewportScroll(): { top: number; left: number } {
  const vp = codeViewport();
  if (!vp) return { ...lastScroll };
  if (full.value && dialogEl.value && !dialogEl.value.open) return { ...lastScroll };
  lastScroll = { top: vp.scrollTop, left: vp.scrollLeft };
  return { ...lastScroll };
}

function restoreViewportScroll(pos: { top: number; left: number }): void {
  const vp = codeViewport();
  if (!vp) return;
  vp.scrollTop = pos.top;
  vp.scrollLeft = pos.left;
  lastScroll = { top: vp.scrollTop, left: vp.scrollLeft };
}

function syncViewportFocusable(): void {
  const vp = codeViewport();
  viewportFocusable.value = Boolean(vp && vp.getAttribute("tabindex") === "0");
}

function detachViewportObserver(): void {
  viewportObserver?.disconnect();
  viewportObserver = null;
  if (observedViewport) {
    observedViewport.removeEventListener("scroll", onViewportScroll);
    observedViewport = null;
  }
}

function attachViewportObserver(): void {
  detachViewportObserver();
  const vp = codeViewport();
  syncViewportFocusable();
  if (!vp) return;
  observedViewport = vp;
  vp.addEventListener("scroll", onViewportScroll, { passive: true });
  lastScroll = { top: vp.scrollTop, left: vp.scrollLeft };
  if (typeof MutationObserver === "undefined") return;
  viewportObserver = new MutationObserver(() => syncViewportFocusable());
  viewportObserver.observe(vp, { attributes: true, attributeFilter: ["tabindex"] });
}

// Block mode interactions.
function toggleFold(): void {
  expanded.value = !expanded.value;
  if (!expanded.value) {
    void nextTick(() => {
      const button = activeBlockRoot()?.querySelector<HTMLElement>(".j3-code-fold");
      if (button && button.getBoundingClientRect().bottom < 0) {
        button.scrollIntoView({ block: "center" });
      }
    });
  }
}

function focusAfterScreen(root: HTMLElement | null): void {
  const focusTarget =
    root?.querySelector<HTMLElement>(".j3-code-screen") ??
    root?.querySelector<HTMLElement>(".j3-code-expand") ??
    root?.querySelector<HTMLElement>(".j3-code-wrap");
  focusTarget?.focus({ preventScroll: true });
}

async function screen(value: boolean): Promise<void> {
  if (full.value === value) return;
  const savedScroll = readViewportScroll();
  const dialog = dialogEl.value;
  if (!value && dialog) {
    if (typeof dialog.close === "function" && dialog.open) dialog.close();
    else dialog.removeAttribute("open");
  }
  full.value = value;
  await nextTick();
  const root = activeBlockRoot();
  if (!root || !root.isConnected || full.value !== value) return;
  if (value && dialog) {
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
  }
  restoreViewportScroll(savedScroll);
  focusAfterScreen(root);
  rail.value?.measure?.();
  syncViewportFocusable();
}

// Escape belongs to the full screen before any window around it.
watch(full, (open, _, cleanup) => {
  if (open) cleanup(pushOverlayLayer(dialogEl, undefined, true).remove);
}, { flush: "post" });
onDeactivated(() => { if (full.value) void screen(false); });

function attachDialogCloseGuard(): void {
  const dialog = dialogEl.value as (HTMLDialogElement & { __j3CloseGuarded?: boolean }) | null;
  if (!dialog || typeof dialog.close !== "function" || dialog.__j3CloseGuarded) return;
  dialog.__j3CloseGuarded = true;
  dialog.close = (returnValue?: string) => {
    if (full.value && dialog.open) {
      readViewportScroll();
    }
    const protoClose = Object.getPrototypeOf(dialog)?.close;
    if (typeof protoClose === "function") protoClose.call(dialog, returnValue);
  };
}

function detachDialogCloseGuard(): void {
  const dialog = dialogEl.value as (HTMLDialogElement & { __j3CloseGuarded?: boolean }) | null;
  if (!dialog || !dialog.__j3CloseGuarded) return;
  delete (dialog as { close?: HTMLDialogElement["close"] }).close;
  delete dialog.__j3CloseGuarded;
}

function onDialogClose(): void {
  if (!full.value || dialogEl.value?.open) return;
  const vp = codeViewport();
  const savedScroll =
    vp && (vp.scrollTop !== 0 || vp.scrollLeft !== 0)
      ? { top: vp.scrollTop, left: vp.scrollLeft }
      : { ...lastScroll };
  lastScroll = { ...savedScroll };
  full.value = false;
  void nextTick(() => {
    const el = surface.value;
    if (!el || !el.isConnected || full.value) return;
    restoreViewportScroll(savedScroll);
    focusAfterScreen(el);
    rail.value?.measure?.();
    syncViewportFocusable();
  });
}

function moveTab(event: KeyboardEvent): void {
  const count = props.tabs?.length ?? 0;
  if (!count) return;
  const idx = clampedTab.value;
  const map: Record<string, number> = {
    ArrowLeft: (idx + count - 1) % count,
    ArrowRight: (idx + 1) % count,
    Home: 0,
    End: count - 1,
  };
  const next = map[event.key];
  if (next === undefined) return;
  event.preventDefault();
  activeTab.value = next;
  const target = (event.currentTarget as HTMLElement | null)?.children[next] as HTMLElement | undefined;
  target?.focus();
}

watch(
  () => (props.tabs ?? []).map((item) => item.label),
  (newLabels, oldLabels) => {
    const len = newLabels.length;
    const root = activeBlockRoot();
    const tablist = root?.querySelector<HTMLElement>(".j3-code-tabs");
    const rootNode = tablist?.getRootNode();
    const activeEl =
      (rootNode && "activeElement" in rootNode
        ? (rootNode as Document | ShadowRoot).activeElement
        : tablist?.ownerDocument.activeElement) ?? null;
    const focusedTabEl = tablist && activeEl && tablist.contains(activeEl) ? (activeEl as HTMLElement) : null;
    const focusedIndex = focusedTabEl ? Array.from(tablist!.querySelectorAll<HTMLElement>(".j3-code-tab")).indexOf(focusedTabEl) : -1;
    const focusedOldLabel = focusedIndex >= 0 ? oldLabels?.[focusedIndex] : undefined;
    const prevActiveLabel = oldLabels?.[activeTab.value];
    const focusedTabRemoved = focusedTabEl !== null && (focusedOldLabel === undefined || !newLabels.includes(focusedOldLabel));

    if (len === 0) {
      activeTab.value = 0;
      if (focusedTabEl) {
        void nextTick(() => {
          const fallback =
            activeBlockRoot()?.querySelector<HTMLElement>(".j3-code-wrap") ??
            activeBlockRoot()?.querySelector<HTMLElement>(".j3-code-screen") ??
            activeBlockRoot()?.querySelector<HTMLElement>(".j3-copy-button button");
          fallback?.focus({ preventScroll: true });
        });
      }
      return;
    }

    if (prevActiveLabel !== undefined && newLabels.includes(prevActiveLabel)) {
      activeTab.value = newLabels.indexOf(prevActiveLabel);
    } else if (activeTab.value >= len) {
      activeTab.value = len - 1;
    }
    if (focusedTabRemoved) {
      void nextTick(() => {
        activeBlockRoot()?.querySelector<HTMLElement>('.j3-code-tab[aria-selected="true"]')?.focus({ preventScroll: true });
      });
    } else if (focusedTabEl && focusedOldLabel !== undefined && newLabels.includes(focusedOldLabel)) {
      const targetIndex = newLabels.indexOf(focusedOldLabel);
      void nextTick(() => {
        const nextTablist = activeBlockRoot()?.querySelector<HTMLElement>(".j3-code-tabs");
        if (!nextTablist) return;
        const doc = nextTablist.ownerDocument;
        const nextRootNode = nextTablist.getRootNode();
        const rootActive =
          (nextRootNode && "activeElement" in nextRootNode
            ? (nextRootNode as Document | ShadowRoot).activeElement
            : doc.activeElement) ?? null;
        const docActive = doc.activeElement ?? null;
        const focusLost =
          (rootActive === null || rootActive === doc.body || rootActive === doc.documentElement) &&
          (docActive === null || docActive === doc.body || docActive === doc.documentElement);
        if (focusLost) {
          const surviving = nextTablist.querySelectorAll<HTMLElement>(".j3-code-tab")[targetIndex];
          surviving?.focus({ preventScroll: true });
        }
      });
    }
  },
);
watch(source, () => {
  expanded.value = false;
});
watch(
  () => props.wrap,
  (value) => {
    wrapped.value = value;
  },
);
watch([source, wrapped, folded], () => {
  void nextTick(() => {
    rail.value?.measure?.();
    syncViewportFocusable();
  });
});
watch([source, grammar, getCodeHighlighterLoader, () => highlightActive?.value], () => {
  if (mounted && shouldHighlight()) void refreshHighlight();
});
watch(
  () => props.inline,
  async (isInline) => {
    if (!mounted) return;
    if (isInline) {
      if (full.value) {
        const dialog = dialogEl.value;
        if (dialog && typeof dialog.close === "function" && dialog.open) dialog.close();
        else dialog?.removeAttribute("open");
        full.value = false;
      }
      detachViewportObserver();
      detachDialogCloseGuard();
    } else {
      activeCopyRequest?.abort();
      dismissPopup();
    }
    await nextTick();
    if (unmounted || props.inline !== isInline) return;
    updateInlineBlocked();
    attachParentObserver();
    if (!isInline) {
      attachViewportObserver();
      attachDialogCloseGuard();
    }
  },
);

onMounted(() => {
  mounted = true;
  if (props.inline) {
    updateInlineBlocked();
    attachParentObserver();
  } else {
    attachViewportObserver();
    attachDialogCloseGuard();
  }
  if (shouldHighlight()) void refreshHighlight();
});

onBeforeUnmount(() => {
  unmounted = true;
  if (full.value && dialogEl.value && typeof dialogEl.value.close === "function" && dialogEl.value.open) {
    dialogEl.value.close();
  }
  detachDialogCloseGuard();
  detachViewportObserver();
  parentObserver?.disconnect();
  parentObserver = null;
  activeCopyRequest?.abort();
  dismissPopup();
});

// Vue strictTemplates + DOM types predate popover and custom data-* attributes; bind them via render-time
// helpers reading $attrs directly so fallthrough attributes added after initial mount stay reactive.
function buildInlineAttrs(fallthrough: Record<string, unknown>): Record<string, unknown> {
  return {
    ...fallthrough,
    "data-lang": grammar.value,
    "data-inline": String(props.copyable),
    "data-value": props.text ?? "",
    "data-path": hasBreak.value || undefined,
    "data-copy-chip": inlineInteractive.value ? "" : undefined,
    "data-pointer-focus": pointerFocus.value ? "" : undefined,
  };
}

const popupAttrs = computed<Record<string, unknown>>(() => ({
  popover: "manual",
  "data-result": popup.value?.state,
  "data-reduced": popup.value?.reduced ? "true" : undefined,
}));

function buildBlockAttrs(fallthrough: Record<string, unknown>): Record<string, unknown> {
  return {
    ...(full.value ? {} : fallthrough),
    "data-lang": grammar.value,
  };
}

function buildDialogAttrs(fallthrough: Record<string, unknown>): Record<string, unknown> {
  return {
    ...(full.value ? fallthrough : {}),
    "data-lang": grammar.value,
  };
}

const lineNumberAttr = (index: number): Record<string, number> | undefined =>
  props.lineNumbers ? { "data-number": index + 1 } : undefined;
</script>

<template>
  <code
    v-if="inline"
    v-bind="buildInlineAttrs($attrs)"
    ref="host"
    class="j3-code j3-code--inline"
    data-j3-cmp="J3Code"
    :data-j3-selectable="String(resolvedSelectable)"
    :tabindex="inlineInteractive ? 0 : undefined"
    :role="inlineInteractive ? 'button' : undefined"
    @pointerdown="onInlinePointerDown"
    @focusout="pointerFocus = false"
    @click="onInlineActivate"
    @keydown="onInlineActivate"
  ><template v-for="(part, i) in inlinePieces" :key="i"><span
    v-if="part.color || part.italic || part.bold"
    :style="{ color: part.color, fontStyle: part.italic ? 'italic' : undefined, fontWeight: part.bold ? '700' : undefined }"
  >{{ part.text }}</span><template v-else>{{ part.text }}</template><wbr v-if="part.break" /></template><Teleport
    v-if="popup && popupTarget"
    :to="popupTarget"
  ><span
    :key="popup.key"
    ref="popupEl"
    class="j3-code--copy-result"
    v-bind="popupAttrs"
    aria-hidden="true"
  >{{ popup.text }}<svg
    viewBox="0 0 16 16"
    width="12"
    height="12"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  ><path :d="popup.state === 'success' ? 'M2 8l4 4 8-9' : 'M3 3l10 10M13 3L3 13'" /></svg></span></Teleport></code>
  <div
    v-else
    ref="surface"
    v-bind="buildBlockAttrs($attrs)"
    class="j3-code"
    :class="{
      'j3-code--folded': folded,
      'j3-code--wrapped': wrapped,
    }"
    data-j3-cmp="J3Code"
    :data-j3-selectable="String(resolvedSelectable)"
  >
    <dialog
      ref="dialogEl"
      v-bind="buildDialogAttrs($attrs)"
      class="j3-code j3-code--wide"
      :class="{ 'j3-code--wrapped': wrapped }"
      data-j3-cmp="J3Code"
      :aria-label="label"
      :data-j3-selectable="String(resolvedSelectable)"
      @cancel.prevent="screen(false)"
      @close="onDialogClose"
    />
    <Teleport :to="dialogEl || 'body'" :disabled="!full || !dialogEl">
    <div class="j3-code-bar">
      <span class="j3-code-label"><span v-if="displayLanguage">{{ displayLanguage }} · </span>{{ label }}</span>
      <slot />
      <div
        v-if="tabs?.length"
        class="j3-code-tabs"
        role="tablist"
        :aria-label="label"
        @keydown="moveTab"
      >
        <button
          v-for="(item, i) in tabs"
          :id="tabId(i)"
          :key="item.label"
          type="button"
          class="j3-code-tab"
          role="tab"
          :aria-selected="clampedTab === i"
          :aria-controls="panelId"
          :tabindex="clampedTab === i ? 0 : -1"
          @click="activeTab = i"
        >{{ item.label }}</button>
      </div>
      <div class="j3-code-actions">
        <J3Button
          class="j3-code-wrap"
          variant="tertiary"
          icon="wrap"
          aria-label="Wrap lines"
          :aria-pressed="wrapped"
          :selectable="false"
          @click="wrapped = !wrapped"
        />
        <J3Button
          v-if="long && !full"
          class="j3-code-expand"
          variant="tertiary"
          :icon="expanded ? 'up' : undefined"
          :aria-label="expanded ? 'Collapse code' : 'Expand code'"
          :aria-expanded="expanded"
          :selectable="false"
          @click="toggleFold"
        >
          <template v-if="!expanded" #icon>
            <svg
              class="j3-code-chevron"
              viewBox="0 0 16 16"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              stroke-width="1.35"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M4.5 6.2L8 9.8l3.5-3.6" />
            </svg>
          </template>
        </J3Button>
        <J3Button
          v-if="!folded"
          class="j3-code-screen"
          variant="tertiary"
          :icon="full ? 'close' : 'fullscreen'"
          :aria-label="full ? 'Exit full screen' : long ? 'Full screen' : 'Expand code'"
          :aria-expanded="full"
          :selectable="false"
          @click="screen(!full)"
        />
        <J3CopyButton
          v-if="copyable"
          :label="'Copy ' + (current?.label || label)"
          :text="source"
          @copy="emit('copy', $event)"
          @error="emit('error', $event)"
        />
      </div>
    </div>
    <J3ScrollArea
      ref="rail"
      class="j3-code-scroll"
      :label="current?.label || label"
      :both="full"
      :horizontal="!full"
      :selectable="selectable"
    >
      <pre
        :id="tabs?.length ? panelId : undefined"
        :role="tabs?.length ? 'tabpanel' : undefined"
        :aria-labelledby="tabs?.length ? tabId(clampedTab) : undefined"
        :aria-label="tabs?.length ? undefined : (current?.label || label)"
        :tabindex="tabs?.length && (!viewportFocusable || held) ? 0 : undefined"
        @focus="hold"
        @blur="release"
      ><code><span
        v-for="(tokens, i) in displayLines"
        :key="i"
        class="j3-code-line"
        :class="{ 'j3-code-line--highlighted': activeHighlights?.includes(i + 1) }"
        v-bind="lineNumberAttr(i)"
      ><span><template v-for="(t, j) in tokens" :key="j"><span
        v-if="t.color || t.italic || t.bold"
        :style="{ color: t.color, fontStyle: t.italic ? 'italic' : undefined, fontWeight: t.bold ? '700' : undefined }"
      >{{ t.text }}</span><template v-else>{{ t.text }}</template></template>{{ i === displayLines.length - 1 ? '' : '\n' }}</span></span></code></pre>
    </J3ScrollArea>
    <div v-if="long && !full" class="j3-code-fold-controls">
      <J3Button
        class="j3-code-fold"
        variant="secondary"
        :aria-expanded="expanded"
        :selectable="false"
        @click="toggleFold"
      >{{ foldText }}</J3Button>
    </div>
    </Teleport>
  </div>
</template>
