<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, shallowRef, useTemplateRef, watch } from "vue";
import { useJ3Config, useSelectable } from "../config";
import { PROSE_ELEMENTS, proseDefaults, type J3ProseProps } from "../metadata/prose";
import { beginCopy, copyHold, useCopyStatus } from "../primitives/copy";
import {
  anchorInlineCopy,
  isInlineCopyBlocked,
  placeInlinePopup,
  readMotionMs,
  type CopyAnchor,
} from "../primitives/inline-copy";
import { parseMarkdown } from "../primitives/markdown";
import { renderMarkdown } from "../primitives/prose-render";

export type { J3ProseElement, J3ProseProps } from "../metadata/prose";

const props = withDefaults(defineProps<J3ProseProps>(), proseDefaults);
defineSlots<{ default?(): unknown }>();
const config = useJ3Config();
const selectable = useSelectable("content", () => props.selectable);
const { region, uid, announce } = useCopyStatus();
const tag = computed(() => (PROSE_ELEMENTS.includes(props.as) ? props.as : proseDefaults.as));
// null renders the default slot; any Markdown, even empty, renders the tree.
const tree = computed(() => (props.markdown == null ? null : parseMarkdown(props.markdown)));
const Markdown = () => renderMarkdown(tree.value ?? [], props.selectable);

const host = useTemplateRef<HTMLElement>("host");
const popupEl = ref<HTMLElement | null>(null);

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
let hostObserver: MutationObserver | null = null;
let pointerStart: [number, number] | null = null;
let unmounted = false;

const COMPONENT_BOUNDARY = ":is([data-j3-cmp], .j3-button, .j3-copy-button):not(.j3-prose-table)";
const BLOCKED_CODE_ANCESTOR = 'pre, a, button, summary, label, [role="button"], [role="link"], [role="checkbox"], [role="tab"], [role="switch"], [role="radio"], [role="option"], [role^="menuitem"], [contenteditable]:not([contenteditable="false"]), .j3-code, .j3-copy-button--field';

/** True when `el` is owned by this J3Prose root without crossing a nested component or inner [data-inline] boundary. */
function owns(el: Element): boolean {
  const root = host.value;
  if (!root || !root.contains(el)) return false;
  if (el.closest("[data-inline]") !== root) return false;
  for (let node = el.parentElement; node && node !== root; node = node.parentElement) {
    if (node.matches(COMPONENT_BOUNDARY)) return false;
  }
  return !el.matches(COMPONENT_BOUNDARY);
}

const suffix = "(opens in new tab)";
const names = new WeakMap<HTMLElement, { original: string | null; generated: string }>();
const hints = new WeakMap<HTMLElement, HTMLElement>();
let hintSerial = 0;

function describeLink(link: HTMLElement, blank: boolean): void {
  const hint = hints.get(link);
  const refs = link.getAttribute("aria-labelledby") ?? "";
  const ids = refs.split(/\s+/).filter(id => id && id !== hint?.id);
  const root = host.value;
  const labelled = ids.length > 0 && root &&
    Array.from(root.querySelectorAll("[id]")).some(el => ids.includes(el.id) && el.textContent?.trim());
  const current = link.getAttribute("aria-label");
  const previous = names.get(link);
  const original = previous && previous.generated === current ? previous.original : current;
  if (blank && labelled) {
    const node = hint ?? link.ownerDocument.createElement("span");
    if (!hint) {
      node.id = `j3-prose-tab-${uid}-${++hintSerial}`;
      node.hidden = true;
      node.textContent = suffix;
      hints.set(link, node);
    }
    if (node.parentNode !== link) link.append(node);
    ids.push(node.id);
  } else if (hint) {
    hint.remove();
    hints.delete(link);
  }
  const nextRefs = ids.join(" ");
  if (refs !== nextRefs) {
    if (nextRefs) link.setAttribute("aria-labelledby", nextRefs);
    else link.removeAttribute("aria-labelledby");
  }

  // Only a label of plain text is copied. The browser names any other link better than its text would.
  const label = original || (link.childElementCount ? "" : link.textContent?.trim());
  let next = original;
  if (blank && !labelled && label && !label.endsWith(suffix)) {
    next = `${label} ${suffix}`;
    names.set(link, { original, generated: next });
  } else names.delete(link);
  if (next === current) return;
  if (next === null) link.removeAttribute("aria-label");
  else link.setAttribute("aria-label", next);
}

/** Whether the browser can find a name in this node: text, an image alternative, a label or a title. */
function hasName(node: Node): boolean {
  if (node.nodeType === Node.TEXT_NODE) return Boolean(node.textContent?.trim());
  if (!(node instanceof Element) || node.matches('[hidden], [aria-hidden="true"]')) return false;
  const refs = node.getAttribute("aria-labelledby")?.split(/\s+/) ?? [];
  return ["aria-label", "alt", "title"].some(name => node.getAttribute(name)?.trim()) ||
    refs.some(id => id && node.ownerDocument.getElementById(id)?.textContent?.trim()) ||
    Array.from(node.childNodes).some(hasName);
}

// Bundlers replace this expression, as they do in Vue itself. A page without a bundler has no `process`.
declare const process: { env: { NODE_ENV?: string } };
let development = false;
try {
  development = process.env.NODE_ENV !== "production";
} catch {
  // Without a build step, stay quiet.
}
const reported = new WeakSet<Element>();
function reportNameless(link: HTMLElement): void {
  if (reported.has(link) || !link.matches("a[href]") || !owns(link) || link.closest('[hidden], [aria-hidden="true"]') || hasName(link)) return;
  reported.add(link);
  console.error("[J3Prose] A slotted link has no accessible name. Give it text, an image alternative or an aria-label.", link);
}

// A code node first encountered under another component belongs to it for
// its lifetime. Cross-owner transfers are outside the ordinary slot contract.
const initialOwnership = new WeakMap<HTMLElement, boolean>();
const ownedChips = new WeakSet<HTMLElement>();
function canCopy(chip: HTMLElement): boolean {
  return props.copyable && owns(chip) && !chip.parentElement?.closest(BLOCKED_CODE_ANCESTOR) && !isInlineCopyBlocked(chip);
}

function prepare(root: HTMLElement): void {
  for (const chip of root.querySelectorAll<HTMLElement>("code")) {
    if (!initialOwnership.has(chip)) initialOwnership.set(chip, owns(chip));
    if (!initialOwnership.get(chip)) continue;
    const managed = ownedChips.has(chip);
    if (canCopy(chip)) {
      if (!managed && chip.matches("[role], [tabindex], [data-copy-chip]")) continue;
      ownedChips.add(chip);
      if (chip.tabIndex !== 0) chip.tabIndex = 0;
      if (chip.getAttribute("role") !== "button") chip.setAttribute("role", "button");
      if (!chip.hasAttribute("data-copy-chip")) chip.dataset.copyChip = "";
    } else if (managed) {
      ownedChips.delete(chip);
      if (chip.getAttribute("role") === "button") chip.removeAttribute("role");
      if (chip.tabIndex === 0) chip.removeAttribute("tabindex");
      delete chip.dataset.copyChip;
      delete chip.dataset.pointerFocus;
    }
  }
  for (const link of root.querySelectorAll<HTMLElement>("a")) {
    const blank = owns(link) && link.matches('a[href][target="_blank"]') && !link.querySelector(".j3-prose-out");
    if (blank || hints.has(link) || names.has(link)) describeLink(link, blank);
    if (development) reportNameless(link);
  }
}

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

function onPointerDown(event: PointerEvent): void {
  pointerStart = [event.clientX, event.clientY];
  const chip = (event.target as Element | null)?.closest<HTMLElement>("[data-copy-chip]");
  if (chip && owns(chip)) chip.dataset.pointerFocus = "";
}

function onFocusOut(event: FocusEvent): void {
  const chip = (event.target as Element | null)?.closest<HTMLElement>("[data-copy-chip]");
  if (chip) delete chip.dataset.pointerFocus;
}

async function onActivate(event: MouseEvent | KeyboardEvent): Promise<void> {
  const chip = (event.target as Element | null)?.closest<HTMLElement>("[data-copy-chip]");
  if (!chip || !ownedChips.has(chip) || !canCopy(chip)) return;
  if (event.type === "keydown") {
    delete chip.dataset.pointerFocus;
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

  const value = chip.dataset.copyValue ?? chip.dataset.value ?? chip.textContent ?? "";
  const anchor = anchorInlineCopy(chip, event);
  const request = beginCopy(chip);
  activeCopyRequest = request;
  request.signal.addEventListener("abort", () => {
    if (activeCopyRequest === request) activeCopyRequest = undefined;
    dismissPopup();
  }, { once: true });

  let ok = true;
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    ok = false;
  }

  if (request.signal.aborted || unmounted || !chip.isConnected) {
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
    while (typeof ShadowRoot !== "undefined" && currentRoot instanceof ShadowRoot) {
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

const popupAttrs = computed<Record<string, unknown>>(() => ({
  popover: "manual",
  "data-result": popup.value?.state,
  "data-reduced": popup.value?.reduced ? "true" : undefined,
}));

watch(() => [props.copyable, props.markdown], () => {
  void nextTick(() => {
    if (host.value) prepare(host.value);
  });
});

let observedRoot: HTMLElement | null = null;
function bindHost(): void {
  const root = host.value;
  if (root === observedRoot) return;
  hostObserver?.disconnect();
  activeCopyRequest?.abort();
  observedRoot = root;
  if (!root) return;
  prepare(root);
  if (typeof MutationObserver !== "undefined") {
    // A changed sibling can make an existing chip eligible or ineligible.
    hostObserver = new MutationObserver(() => prepare(root));
    hostObserver.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
      attributeFilter: ["role", "class", "contenteditable", "data-j3-cmp", "id", "data-inline", "data-copy-value", "data-value", "target", "href", "aria-label", "aria-labelledby"],
    });
  }
}
onMounted(bindHost);
onUpdated(bindHost);

onBeforeUnmount(() => {
  unmounted = true;
  hostObserver?.disconnect();
  hostObserver = null;
  activeCopyRequest?.abort();
  dismissPopup();
});
</script>

<template>
  <component
    :is="tag"
    ref="host"
    :class="['j3-prose', { 'j3-prose--compact': compact }]"
    data-j3-cmp="J3Prose"
    :data-inline="String(copyable)"
    :data-j3-selectable="String(selectable)"
    @pointerdown="onPointerDown"
    @focusout="onFocusOut"
    @click="onActivate"
    @keydown="onActivate"
  >
    <Markdown v-if="tree" />
    <slot v-else />
    <Teleport
      v-if="region.owners[0] === uid && region.target"
      :to="region.target"
    ><div class="j3-code-live" role="status" aria-live="polite" aria-atomic="true">{{ region.message }}</div></Teleport>
    <Teleport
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
    ><path :d="popup.state === 'success' ? 'M2 8l4 4 8-9' : 'M3 3l10 10M13 3L3 13'" /></svg></span></Teleport>
  </component>
</template>
