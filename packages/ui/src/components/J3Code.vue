<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useId, useTemplateRef, watch } from "vue";
import { useJ3Config, useSelectable } from "../config";
import {
  codeDefaults,
  type J3CodeEvents,
  type J3CodeProps,
  type J3CodeSlots,
} from "../metadata/code";
import { getCodeHighlighterLoader } from "../primitives/code-registry";
import {
  highlightCodeLines,
  normalizeCodeLang,
  splitCodeLines,
  splitInlinePieces,
  type CodeToken,
} from "../primitives/code-highlight";
import { beginCopy, copyHold, useCopyStatus } from "../primitives/copy";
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

defineOptions({ name: "J3Code" });

export type { J3CodeEvents, J3CodeProps, J3CodeSlots, J3CodeTab } from "../metadata/code";

const props = withDefaults(defineProps<J3CodeProps>(), codeDefaults);
const emit = defineEmits<J3CodeEvents>();
defineSlots<J3CodeSlots>();

const config = useJ3Config();
const resolvedSelectable = useSelectable("content", () => props.selectable);
const { region, uid, announce } = useCopyStatus();
const baseId = useId();
const tabId = (index: number) => `${baseId}-tab-${index}`;
const panelId = `${baseId}-panel`;

const host = useTemplateRef<HTMLElement>("host");
const surface = ref<HTMLElement | null>(null);
const rail = ref<{ measure?: () => void } | null>(null);
const popupEl = ref<HTMLElement | null>(null);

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
const foldText = computed(() => (folded.value ? `Show all ${rawLines.value.length} lines` : "Show less"));

interface CachedHighlight {
  text: string;
  lang: string;
  lines: CodeToken[][];
}

const highlighted = shallowRef<CachedHighlight | null>(null);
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
const popupTarget = shallowRef<Element | null>(null);
let popupSerial = 0;
let popupTimer: ReturnType<typeof setTimeout> | undefined;
let activeCopyRequest: AbortController | undefined;
let disconnectObserver: MutationObserver | null = null;

function dismissPopup(): void {
  clearTimeout(popupTimer);
  popupTimer = undefined;
  disconnectObserver?.disconnect();
  disconnectObserver = null;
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
  popupTarget.value =
    (popover?.matches(":popover-open") && popover) ||
    (dialog?.matches(":modal") && dialog) ||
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

  if (typeof MutationObserver !== "undefined" && chip.ownerDocument.body) {
    disconnectObserver = new MutationObserver(() => {
      if (!chip.isConnected) request.abort();
    });
    disconnectObserver.observe(chip.ownerDocument.body, { subtree: true, childList: true });
  }

  const totalMs = copyHold(el) + 2 * readMotionMs(el, "--v5-motion-motion-fast", 100);
  popupTimer = setTimeout(() => request.abort(), totalMs);
}

// Block mode interactions.
function toggleFold(): void {
  expanded.value = !expanded.value;
  if (!expanded.value) {
    void nextTick(() => {
      const button = surface.value?.querySelector<HTMLElement>(".j3-code-fold");
      if (button && button.getBoundingClientRect().bottom < 0) {
        button.scrollIntoView({ block: "center" });
      }
    });
  }
}

async function screen(value: boolean): Promise<void> {
  if (!value) {
    const dialog = surface.value as HTMLDialogElement | null;
    if (dialog && typeof dialog.close === "function" && dialog.open) dialog.close();
    else dialog?.removeAttribute("open");
  }
  full.value = value;
  await nextTick();
  const el = surface.value;
  if (!el || !el.isConnected || full.value !== value) return;
  if (value) {
    const dialog = el as HTMLDialogElement;
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
  }
  const focusTarget =
    el.querySelector<HTMLElement>(".j3-code-screen") ??
    el.querySelector<HTMLElement>(".j3-code-expand") ??
    el.querySelector<HTMLElement>(".j3-code-wrap");
  focusTarget?.focus({ preventScroll: true });
  rail.value?.measure?.();
}

function onDialogClose(): void {
  if (!full.value) return;
  full.value = false;
  void nextTick(() => {
    const el = surface.value;
    if (!el || !el.isConnected || full.value) return;
    const focusTarget =
      el.querySelector<HTMLElement>(".j3-code-screen") ??
      el.querySelector<HTMLElement>(".j3-code-expand") ??
      el.querySelector<HTMLElement>(".j3-code-wrap");
    focusTarget?.focus({ preventScroll: true });
    rail.value?.measure?.();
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
  () => props.tabs?.length ?? 0,
  (len) => {
    if (len === 0) {
      activeTab.value = 0;
      return;
    }
    if (activeTab.value >= len) {
      const tablist = surface.value?.querySelector<HTMLElement>(".j3-code-tabs");
      const activeEl = tablist?.ownerDocument.activeElement ?? null;
      const focusedRemovedTab = Boolean(tablist && activeEl && tablist.contains(activeEl));
      activeTab.value = len - 1;
      if (focusedRemovedTab) {
        void nextTick(() => {
          surface.value?.querySelector<HTMLElement>('.j3-code-tab[aria-selected="true"]')?.focus({ preventScroll: true });
        });
      }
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
  void nextTick(() => rail.value?.measure?.());
});
watch([source, grammar, getCodeHighlighterLoader], () => {
  if (mounted) void refreshHighlight();
});
watch(
  () => props.inline,
  async (isInline) => {
    if (!mounted) return;
    if (isInline) {
      if (full.value) {
        const dialog = surface.value as HTMLDialogElement | null;
        if (dialog && typeof dialog.close === "function" && dialog.open) dialog.close();
        else dialog?.removeAttribute("open");
        full.value = false;
      }
    } else {
      activeCopyRequest?.abort();
      dismissPopup();
    }
    await nextTick();
    updateInlineBlocked();
    attachParentObserver();
  },
);

onMounted(() => {
  mounted = true;
  if (props.inline) {
    updateInlineBlocked();
    attachParentObserver();
  }
  void refreshHighlight();
});

onBeforeUnmount(() => {
  unmounted = true;
  if (full.value && surface.value && typeof (surface.value as HTMLDialogElement).close === "function" && (surface.value as HTMLDialogElement).open) {
    (surface.value as HTMLDialogElement).close();
  }
  parentObserver?.disconnect();
  parentObserver = null;
  activeCopyRequest?.abort();
  dismissPopup();
});
</script>

<template>
  <code
    v-if="inline"
    ref="host"
    class="j3-code j3-code--inline"
    data-j3-cmp="J3Code"
    :data-lang="grammar"
    :data-j3-selectable="String(resolvedSelectable)"
    :data-inline="String(copyable)"
    :data-value="text ?? ''"
    :data-path="hasBreak || undefined"
    :tabindex="inlineInteractive ? 0 : undefined"
    :role="inlineInteractive ? 'button' : undefined"
    :data-copy-chip="inlineInteractive ? '' : undefined"
    :data-pointer-focus="pointerFocus ? '' : undefined"
    @pointerdown="onInlinePointerDown"
    @focusout="pointerFocus = false"
    @click="onInlineActivate"
    @keydown="onInlineActivate"
  ><template v-for="(part, i) in inlinePieces" :key="i"><span
    v-if="part.color || part.italic || part.bold"
    :style="{ color: part.color, fontStyle: part.italic ? 'italic' : undefined, fontWeight: part.bold ? '700' : undefined }"
  >{{ part.text }}</span><template v-else>{{ part.text }}</template><wbr v-if="part.break" /></template><Teleport
    v-if="region.owners[0] === uid && region.target"
    :to="region.target"
  ><div class="j3-code-live" role="status" aria-live="polite" aria-atomic="true">{{ region.message }}</div></Teleport><Teleport
    v-if="popup && popupTarget"
    :to="popupTarget"
  ><span
    :key="popup.key"
    ref="popupEl"
    class="j3-code--copy-result"
    popover="manual"
    aria-hidden="true"
    :data-result="popup.state"
    :data-reduced="popup.reduced ? 'true' : undefined"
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
  <component
    :is="full ? 'dialog' : 'div'"
    v-else
    ref="surface"
    class="j3-code"
    :class="{
      'j3-code--folded': folded,
      'j3-code--wrapped': wrapped,
      'j3-code--wide': full,
    }"
    data-j3-cmp="J3Code"
    :data-lang="grammar"
    :aria-label="full ? label : undefined"
    :data-j3-selectable="String(resolvedSelectable)"
    @cancel.prevent="screen(false)"
    @close="onDialogClose"
  >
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
      ><code><span
        v-for="(tokens, i) in displayLines"
        :key="i"
        class="j3-code-line"
        :class="{ 'j3-code-line--highlighted': activeHighlights?.includes(i + 1) }"
        :data-number="lineNumbers ? i + 1 : undefined"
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
    <Teleport
      v-if="region.owners[0] === uid && region.target"
      :to="region.target"
    >
      <div class="j3-code-live" role="status" aria-live="polite" aria-atomic="true">{{ region.message }}</div>
    </Teleport>
  </component>
</template>
