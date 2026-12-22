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
const HINT = "j3-prose-tab-hint";
const names = new WeakMap<HTMLElement, { original: string | null; generated: string }>();
const hints = new WeakMap<HTMLElement, HTMLElement>();
const describedLinks = new Set<HTMLElement>();
let hintSerial = 0;

const idsOf = (el: Element) => (el.getAttribute("aria-labelledby") ?? "").split(/\s+/).filter(Boolean);

/** The element an id names in the same document, shadow tree or detached tree. */
function byId(from: Element, id: string): Element | null {
  return (from.getRootNode() as ParentNode).querySelector(`[id="${id.replace(/["\\]/g, "\\$&")}"]`);
}

interface Naming {
  /** The link's own cue, which is not part of the author's name. */
  skip?: Element;
  /** Inside a referenced label, which does not follow references of its own. */
  referenced?: boolean;
  /** Inside content its own markup makes invisible, which a part of it can undo. */
  invisible?: boolean;
}
interface LabelSource { el: Element | null; name: string; skip?: Element }

const NOT_CONTENT = 'style, script, template, noscript, [hidden], [aria-hidden="true"]';
/** Hidden by its own markup, as v-show does. What a stylesheet hides is left to the browser. */
const isHidden = (el: Element) => el.matches(NOT_CONTENT) || (el as HTMLElement).style?.display === "none";

function labelName(el: Element | null, skip?: Element): string {
  return el ? ownName(el, { skip, referenced: true }) : "";
}

/** The name an element has by its markup: a referenced label, a label, an image alternative, content, then a title. */
function ownName(el: Element, how: Naming): string {
  if (el === how.skip) return "";
  const own = (name: string) => how.invisible ? "" : el.getAttribute(name)?.trim();
  const refs = how.referenced || how.invisible ? "" : idsOf(el).map(id => labelName(byId(el, id), how.skip)).join(" ").trim();
  // An empty alternative marks a decorative image, whatever its title says.
  if (!refs && !own("aria-label") && own("alt") === "" && el.hasAttribute("alt")) return "";
  return refs || own("aria-label") || own("alt") || contentName(el, how) || own("title") || "";
}
function contentName(el: Element, how: Naming): string {
  return Array.from(el.childNodes, child => {
    if (child.nodeType === Node.TEXT_NODE) return how.invisible ? "" : child.textContent;
    if (!(child instanceof Element) || isHidden(child)) return "";
    const visibility = (child as HTMLElement).style?.visibility;
    return ownName(child, visibility ? { ...how, invisible: visibility !== "visible" } : how);
  }).join("").trim();
}

// The new-tab cue must never become a whole name, so it only joins content every browser names from: plain text,
// ordinary inline elements and images with an alternative (A187). Anything else is left as the author wrote it.
const NAMING = "span, b, strong, em, i, u, s, small, mark, code, kbd, samp, var, sub, sup, abbr, cite, q, dfn, time, ins, del, bdi, bdo, picture";
const OWN_NAMING = "[role], [inert], [aria-label], [aria-labelledby], [contenteditable]";
const VISIBLE = /[\p{L}\p{N}\p{P}\p{S}]/u;
function surelyNames(el: Element, skip?: Element, invisible = false): boolean {
  return Array.from(el.childNodes).some(child => {
    if (child.nodeType === Node.TEXT_NODE) return !invisible && VISIBLE.test(child.textContent ?? "");
    if (!(child instanceof HTMLElement) || child === skip || isHidden(child) || child.matches(OWN_NAMING)) return false;
    const unseen = child.style.visibility ? child.style.visibility !== "visible" : invisible;
    if (child.matches("img")) return !unseen && VISIBLE.test(child.getAttribute("alt") ?? "");
    return child.matches(NAMING) && !child.shadowRoot && surelyNames(child, skip, unseen);
  });
}

// Labels may live outside the prose. They are kept as they were when their links were described.
const labelSources = new Map<string, LabelSource>();
let labelObserver: MutationObserver | undefined;
let labelTree: Node | undefined;
function watchLabels(root: HTMLElement): void {
  const tree = labelSources.size ? root.getRootNode() : undefined;
  if (tree === labelTree) return;
  labelObserver?.disconnect();
  labelTree = tree;
  if (!tree || typeof MutationObserver === "undefined") return;
  labelObserver = new MutationObserver(records => {
    const current = host.value;
    if (!current) return;
    for (const [id, { el, name, skip }] of labelSources) {
      const next = byId(current, id);
      if (next !== el || (records.some(record => el?.contains(record.target)) && labelName(el, skip) !== name)) {
        settle(current);
        return;
      }
    }
  });
  labelObserver.observe(tree, {
    subtree: true, childList: true, characterData: true,
    attributeFilter: ["id", "aria-label", "alt", "title", "hidden", "aria-hidden", "style"],
  });
}

/** Adds the new-tab cue to a link that has a name, and takes it away again when it no longer applies. */
function describeLink(link: HTMLElement, blank: boolean): void {
  const hint = hints.get(link);
  const ids = idsOf(link).filter(id => id !== hint?.id);
  let sureLabel = false;
  const labels = blank ? ids.map(id => {
    const el = byId(link, id);
    const name = labelName(el, hint);
    labelSources.set(id, { el, name, skip: hint });
    if (el && (el.getAttribute("aria-label")?.trim() || surelyNames(el, hint) || (el.matches("img") && name))) sureLabel = true;
    return name;
  }).join(" ").trim() : "";
  const current = link.getAttribute("aria-label");
  const previous = names.get(link);
  const original = previous && previous.generated === current ? previous.original : current;
  const authored = labels || original?.trim() || "";
  const content = blank ? contentName(link, { skip: hint }) : "";
  const title = link.getAttribute("title")?.trim();
  const name = authored || content || title || "";
  const uncued = blank && !name.includes(suffix);
  const elements = Array.from(link.children).some(child => child !== hint);
  // Elements keep the browser's own name, with the cue in their content. Beside a title the cue could take its place.
  const rich = uncued && !authored && elements && !title && surelyNames(link, hint);
  const labelled = uncued && labels !== "" && sureLabel;
  // An author's aria-label, or a link of text alone (or only a title), gets a label with the cue.
  const spoken = uncued && !labels && name !== "" && (authored !== "" || !elements);
  const refs = [...ids];
  if (labelled || rich) {
    const node = hint ?? link.ownerDocument.createElement("span");
    if (!hint) {
      node.id = `j3-prose-tab-${uid}-${++hintSerial}`;
      node.className = HINT;
      node.textContent = suffix;
      hints.set(link, node);
    }
    if (node.hidden !== !rich) node.hidden = !rich;
    if (link.lastChild !== node) link.append(node);
    if (labelled) refs.push(node.id);
  } else if (hint) {
    hint.remove();
    hints.delete(link);
  }
  const labelledBy = refs.join(" ");
  if ((link.getAttribute("aria-labelledby") ?? "") !== labelledBy) {
    if (labelledBy) link.setAttribute("aria-labelledby", labelledBy);
    else link.removeAttribute("aria-labelledby");
  }

  let next = original;
  if (spoken) {
    next = `${name} ${suffix}`;
    names.set(link, { original, generated: next });
  } else names.delete(link);
  if (hints.has(link) || names.has(link)) describedLinks.add(link);
  else describedLinks.delete(link);
  if (next === current) return;
  if (next === null) link.removeAttribute("aria-label");
  else link.setAttribute("aria-label", next);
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
  if (reported.has(link) || !link.matches("a[href]") || !owns(link) || link.closest('[hidden], [aria-hidden="true"]') || ownName(link, { skip: hints.get(link) })) return;
  reported.add(link);
  console.error("[J3Prose] A slotted link has no accessible name. Give it text, an image alternative or an aria-label.", link);
}

// A code node first encountered under another component belongs to it for
// its lifetime. Cross-owner transfers are outside the ordinary slot contract.
const initialOwnership = new WeakMap<HTMLElement, boolean>();
const ownedChips = new Set<HTMLElement>();
function canCopy(chip: HTMLElement): boolean {
  return props.copyable && owns(chip) && !chip.parentElement?.closest(BLOCKED_CODE_ANCESTOR) && !isInlineCopyBlocked(chip);
}

// Attributes the author wrote on a chip Prose manages, even with the value Prose had given them.
const authored = new Map<Node, Set<string>>();
function noteAuthored(records: MutationRecord[]): void {
  for (const { target, attributeName: name } of records) {
    if ((name !== "role" && name !== "tabindex") || !ownedChips.has(target as HTMLElement)) continue;
    const set = authored.get(target) ?? new Set();
    if ((target as Element).hasAttribute(name)) set.add(name);
    else set.delete(name);
    if (set.size) authored.set(target, set);
    else authored.delete(target);
  }
}
/** Takes back what Prose added to a chip and leaves what its author wrote. */
function release(chip: HTMLElement): void {
  ownedChips.delete(chip);
  for (const name of ["role", "tabindex"]) if (!authored.get(chip)?.has(name)) chip.removeAttribute(name);
  delete chip.dataset.copyChip;
  delete chip.dataset.pointerFocus;
}

/** Prepares the content until nothing changes. Whatever the observer reports afterwards was written by someone else. */
function settle(root: HTMLElement, records: MutationRecord[] = []): void {
  noteAuthored([...records, ...(hostObserver?.takeRecords() ?? [])]);
  for (let pass = 0; pass < 4; pass++) {
    prepare(root);
    authored.clear();
    if (!hostObserver?.takeRecords().length) break;
  }
}

function prepare(root: HTMLElement): void {
  // Content that moved out of this prose takes nothing of it along.
  for (const chip of ownedChips) if (!root.contains(chip)) release(chip);
  for (const link of describedLinks) if (!root.contains(link)) describeLink(link, false);
  for (const chip of root.querySelectorAll<HTMLElement>("code")) {
    if (!initialOwnership.has(chip)) initialOwnership.set(chip, owns(chip));
    if (!initialOwnership.get(chip)) continue;
    const managed = ownedChips.has(chip);
    if (canCopy(chip) && !authored.has(chip)) {
      if (!managed && chip.matches("[role], [tabindex], [data-copy-chip]")) continue;
      ownedChips.add(chip);
      if (chip.tabIndex !== 0) chip.tabIndex = 0;
      if (chip.getAttribute("role") !== "button") chip.setAttribute("role", "button");
      if (!chip.hasAttribute("data-copy-chip")) chip.dataset.copyChip = "";
    } else if (managed) release(chip);
  }
  labelSources.clear();
  for (const link of root.querySelectorAll<HTMLElement>("a")) {
    const blank = owns(link) && link.matches('a[href][target="_blank"]') && !link.querySelector(".j3-prose-out");
    if (blank || describedLinks.has(link)) describeLink(link, blank);
    if (development) reportNameless(link);
  }
  watchLabels(root);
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

/** The code as its author wrote it, without the cue of a link inside it. */
function codeText(chip: HTMLElement): string {
  const copy = chip.cloneNode(true) as HTMLElement;
  for (const hint of copy.querySelectorAll(`.${HINT}`)) hint.remove();
  return copy.textContent ?? "";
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

  const value = chip.dataset.copyValue ?? chip.dataset.value ?? codeText(chip);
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
    if (host.value) settle(host.value);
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
  if (typeof MutationObserver !== "undefined") {
    // A changed sibling can make an existing chip eligible or ineligible.
    hostObserver = new MutationObserver(records => {
      // Styles matter only where they can show or hide part of a link's name.
      if (records.some(({ attributeName, target }) => attributeName !== "style" || (target as Element).closest("a"))) settle(root, records);
    });
    hostObserver.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
      attributeFilter: ["role", "class", "contenteditable", "data-j3-cmp", "id", "data-inline", "data-copy-value", "data-value", "target", "href", "aria-label", "aria-labelledby", "tabindex", "alt", "title", "hidden", "aria-hidden", "style"],
    });
  }
  settle(root);
}
onMounted(bindHost);
onUpdated(bindHost);

onBeforeUnmount(() => {
  unmounted = true;
  labelObserver?.disconnect();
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
