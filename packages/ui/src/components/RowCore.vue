<script lang="ts">
import {
  Comment,
  defineComponent,
  Fragment,
  h,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  Text,
  type PropType,
  type VNode,
} from "vue";
import { useJ3Config, useSelectable, type J3Selectable } from "../config";
import type { J3StatusState } from "../metadata/display";
import { textOf } from "../metadata/text";
import { useRowActions } from "../primitives/row";
import { linkAttrs } from "../primitives/url";
import J3Badge from "./J3Badge.vue";
import J3Button from "./J3Button.vue";
import J3Status from "./J3Status.vue";

function hasRenderableVNodes(vnodes: readonly VNode[] | undefined): boolean {
  if (!vnodes?.length) return false;
  for (const node of vnodes) {
    if (node == null || node.type === Comment) continue;
    if (node.type === Text) {
      if (typeof node.children === "string" && node.children.trim() === "") continue;
      return true;
    }
    if (node.type === Fragment) {
      if (Array.isArray(node.children) && hasRenderableVNodes(node.children as VNode[])) return true;
      continue;
    }
    return true;
  }
  return false;
}

const moreIcon = () =>
  h(
    "svg",
    {
      viewBox: "0 0 16 16",
      width: "18",
      height: "18",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "1.35",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
      focusable: "false",
    },
    [
      h("circle", { cx: "3.5", cy: "8", r: "1.1" }),
      h("circle", { cx: "8", cy: "8", r: "1.1" }),
      h("circle", { cx: "12.5", cy: "8", r: "1.1" }),
    ],
  );

export default /* @__PURE__ */ defineComponent({
  name: "RowCore",
  props: {
    kind: { type: String as PropType<"list" | "activity">, required: true },
    hasActivate: { type: Boolean, default: false },
    title: { type: String, default: undefined },
    meta: { type: String, default: undefined },
    value: { type: [String, Number] as PropType<string | number | undefined>, default: undefined },
    state: { type: String as PropType<J3StatusState | undefined>, default: undefined },
    detail: { type: String, default: undefined },
    time: { type: String, default: undefined },
    count: { type: Number, default: undefined },
    unread: { type: Boolean, default: false },
    active: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    interactive: { type: Boolean, default: false },
    href: { type: String, default: undefined },
    selectable: { type: [Boolean, String] as PropType<J3Selectable | undefined>, default: undefined },
  },
  emits: {
    select: () => true,
    activate: (_event: MouseEvent) => true,
  },
  setup(props, { attrs, emit, slots }) {
    const config = useJ3Config();
    const selectable = useSelectable("content", () => props.selectable);
    const rowActions = useRowActions();
    const rootRef = ref<HTMLElement | null>(null);
    const savedTabindex = new Map<Element, string | null>();
    const elementRetries = new Map<Element, number>();
    const quarantinedInert = new Map<Element, boolean>();
    let inertAttempts = new WeakMap<Element, number>();
    let exhaustedElements = new WeakSet<Element>();
    let observer: MutationObserver | null = null;
    let syncing = false;
    let continuationToken = 0;
    let pendingToken: number | null = null;
    let pendingTimer: ReturnType<typeof setTimeout> | null = null;
    let settleTimer: ReturnType<typeof setTimeout> | null = null;
    let burstActivityId = 0;
    let microtaskStreak = 0;
    let macrotaskStreak = 0;
    let followUpSteps = 0;
    let needsDeferredSync = false;
    let unmounted = false;
    let trackedDoc: Document | null = null;
    let tabDirection: "forward" | "backward" | null = null;
    let tabDirectionTimer: ReturnType<typeof setTimeout> | null = null;

    const MAX_SYNC_PASSES = 8;
    const MAX_MICROTASK_STREAK = 4;
    const MAX_MACROTASK_STREAK = 2;
    const MAX_FOLLOWUP_STEPS = 6;
    const MAX_ELEMENT_RETRIES = 4;
    const MAX_INERT_ATTEMPTS = 2;

    function clearTabDirection(): void {
      tabDirection = null;
      if (tabDirectionTimer !== null) {
        clearTimeout(tabDirectionTimer);
        tabDirectionTimer = null;
      }
    }

    function onDocumentKeydown(event: KeyboardEvent): void {
      if (event.key === "Tab" && !event.altKey && !event.ctrlKey && !event.metaKey) {
        tabDirection = event.shiftKey ? "backward" : "forward";
        if (tabDirectionTimer !== null) clearTimeout(tabDirectionTimer);
        tabDirectionTimer = setTimeout(() => {
          tabDirectionTimer = null;
          tabDirection = null;
        }, 0);
      } else {
        clearTabDirection();
      }
    }

    function onDocumentPointerdown(): void {
      clearTabDirection();
    }

    function onDocumentFocusin(): void {
      clearTabDirection();
    }

    function attachTabTracking(root: HTMLElement): void {
      const doc = root.ownerDocument;
      if (!doc || trackedDoc === doc) return;
      detachTabTracking();
      trackedDoc = doc;
      doc.addEventListener("keydown", onDocumentKeydown, true);
      doc.addEventListener("pointerdown", onDocumentPointerdown, true);
      doc.addEventListener("mousedown", onDocumentPointerdown, true);
      doc.addEventListener("focusin", onDocumentFocusin, false);
    }

    function detachTabTracking(): void {
      clearTabDirection();
      if (!trackedDoc) return;
      trackedDoc.removeEventListener("keydown", onDocumentKeydown, true);
      trackedDoc.removeEventListener("pointerdown", onDocumentPointerdown, true);
      trackedDoc.removeEventListener("mousedown", onDocumentPointerdown, true);
      trackedDoc.removeEventListener("focusin", onDocumentFocusin, false);
      trackedDoc = null;
    }

    function cancelBurstReset(): void {
      if (settleTimer !== null) {
        clearTimeout(settleTimer);
        settleTimer = null;
      }
    }

    function scheduleBurstReset(): void {
      cancelBurstReset();
      const activity = burstActivityId;
      const timer: ReturnType<typeof setTimeout> = setTimeout(() => {
        if (settleTimer === timer) settleTimer = null;
        if (unmounted || !props.disabled || pendingToken !== null || burstActivityId !== activity) return;
        const runDeferred = needsDeferredSync;
        needsDeferredSync = false;
        microtaskStreak = 0;
        macrotaskStreak = 0;
        followUpSteps = 0;
        elementRetries.clear();
        if (runDeferred && rootRef.value) {
          runFallbackFollowup(rootRef.value);
        }
      }, 0);
      settleTimer = timer;
    }

    function cancelContinuation(): void {
      continuationToken += 1;
      pendingToken = null;
      if (pendingTimer !== null) {
        clearTimeout(pendingTimer);
        pendingTimer = null;
      }
      cancelBurstReset();
      burstActivityId += 1;
      microtaskStreak = 0;
      macrotaskStreak = 0;
      followUpSteps = 0;
      needsDeferredSync = false;
      elementRetries.clear();
    }
    let hadActions = false;

    const CONTROL_SELECTOR =
      'button:not(.j3-row-action):not(.j3-row-more), input, select, textarea, a[href]:not(.j3-row-action), summary, area[href], audio[controls], video[controls], iframe, object, embed, [tabindex]:not([tabindex="-1"]), [contenteditable]:not([contenteditable="false"])';
    const LEAF_INTERACTIVE_SELECTOR =
      "button, input, select, textarea, a[href], summary, area[href], audio[controls], video[controls], iframe, object, embed";
    const STATIC_TEXT_CONTAINER_SELECTOR =
      "p, div, section, article, aside, main, nav, header, footer, blockquote, ul, ol, dl, table, figure, figcaption, details, dialog, address, pre, h1, h2, h3, h4, h5, h6";
    const NATIVELY_FOCUSABLE_SELECTOR =
      'a[href], area[href], button, input:not([type="hidden"]), select, textarea, summary, audio[controls], video[controls], iframe, object, embed, [contenteditable]:not([contenteditable="false"])';
    const EXTERNAL_FOCUSABLE_SELECTOR =
      'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, audio[controls], video[controls], iframe, object, embed, [contenteditable]:not([contenteditable="false"]), [tabindex]:not([tabindex="-1"])';

    function hasStaticTextContainerDescendant(el: HTMLElement): boolean {
      const containers = el.querySelectorAll(STATIC_TEXT_CONTAINER_SELECTOR);
      for (const container of containers) {
        if ((container.textContent ?? "").trim() !== "") return true;
      }
      return false;
    }

    function canSafelyQuarantineWithInert(el: Element): el is HTMLElement {
      if (typeof HTMLElement === "undefined" || !(el instanceof HTMLElement)) return false;
      if (el.tagName.includes("-") || el.hasAttribute("is") || el.shadowRoot !== null) return false;
      if (!el.matches(LEAF_INTERACTIVE_SELECTOR)) return false;
      if (hasStaticTextContainerDescendant(el)) return false;
      return true;
    }

    function restoreTabindex(el: Element, prev: string | null): void {
      if (prev === null) el.removeAttribute("tabindex");
      else el.setAttribute("tabindex", prev);
    }

    function stopObserving(): void {
      observer?.disconnect();
      observer = null;
    }

    function recordOwnerMutation(rec: MutationRecord): void {
      if (rec.type !== "attributes" || !(rec.target instanceof Element)) return;
      if (rec.attributeName === "tabindex") {
        savedTabindex.set(rec.target, rec.target.getAttribute("tabindex"));
      } else if (rec.attributeName === "inert") {
        if (rec.target.hasAttribute("inert")) {
          if (quarantinedInert.has(rec.target)) {
            quarantinedInert.set(rec.target, false);
          }
        } else if (quarantinedInert.has(rec.target)) {
          quarantinedInert.delete(rec.target);
          if ((inertAttempts.get(rec.target) ?? 0) >= MAX_INERT_ATTEMPTS) {
            exhaustedElements.add(rec.target);
          }
        }
      }
    }

    function recordOwnerMutations(records: readonly MutationRecord[]): void {
      for (const rec of records) {
        recordOwnerMutation(rec);
      }
    }

    function isActionableMutation(rec: MutationRecord): boolean {
      if (rec.type === "attributes" && rec.target instanceof Element) {
        if (exhaustedElements.has(rec.target)) return false;
        if (
          (rec.attributeName === "inert" || rec.attributeName === "tabindex") &&
          quarantinedInert.has(rec.target)
        ) {
          return false;
        }
        return true;
      }
      if (rec.type === "childList") {
        return true;
      }
      return false;
    }

    function hasActionableMutations(records: readonly MutationRecord[]): boolean {
      for (const rec of records) {
        if (isActionableMutation(rec)) return true;
      }
      return false;
    }

    function drainConsumerMutations(
      skipSelfTarget?: Element,
      skipSelfAttr: "tabindex" | "inert" = "tabindex",
    ): boolean {
      if (!observer) return false;
      const records = observer.takeRecords();
      let skipped = false;
      let hasConsumerMutation = false;
      for (const rec of records) {
        if (
          skipSelfTarget &&
          !skipped &&
          rec.type === "attributes" &&
          rec.attributeName === skipSelfAttr &&
          rec.target === skipSelfTarget
        ) {
          skipped = true;
          continue;
        }
        recordOwnerMutation(rec);
        if (isActionableMutation(rec)) {
          hasConsumerMutation = true;
        }
      }
      return hasConsumerMutation;
    }

    function quarantineElement(el: Element, root: HTMLElement): boolean {
      if (el === root || quarantinedInert.has(el) || exhaustedElements.has(el)) return false;
      if (!canSafelyQuarantineWithInert(el)) {
        exhaustedElements.add(el);
        return false;
      }
      if (el.hasAttribute("inert") || el.inert === true) {
        quarantinedInert.set(el, false);
        return false;
      }
      const attempts = inertAttempts.get(el) ?? 0;
      if (attempts >= MAX_INERT_ATTEMPTS) {
        exhaustedElements.add(el);
        return false;
      }
      inertAttempts.set(el, attempts + 1);
      const preMut = drainConsumerMutations();
      el.setAttribute("inert", "");
      quarantinedInert.set(el, true);
      const postMut = drainConsumerMutations(el, "inert");
      if (!el.hasAttribute("inert") && quarantinedInert.get(el) === true) {
        quarantinedInert.delete(el);
        if (attempts + 1 >= MAX_INERT_ATTEMPTS) {
          exhaustedElements.add(el);
        }
      }
      return preMut || postMut;
    }

    function quarantineRemainingControls(root: HTMLElement): boolean {
      let sawMutation = false;
      const current = root.querySelectorAll<Element>(CONTROL_SELECTOR);
      for (const el of current) {
        if (el === root || quarantinedInert.has(el) || exhaustedElements.has(el)) continue;
        const attr = el.getAttribute("tabindex");
        if (!savedTabindex.has(el) || attr !== "-1") {
          savedTabindex.set(el, attr);
        }
        if (attr !== "-1") {
          if (!canSafelyQuarantineWithInert(el) && (elementRetries.get(el) ?? 0) < MAX_ELEMENT_RETRIES) {
            sawMutation = true;
            continue;
          }
          if (quarantineElement(el, root)) sawMutation = true;
        }
      }
      return sawMutation;
    }

    function blurActiveInside(root: HTMLElement): boolean {
      const activeEl = typeof document !== "undefined" ? document.activeElement : null;
      if (
        activeEl instanceof Element &&
        activeEl !== root &&
        root.contains(activeEl) &&
        typeof (activeEl as HTMLElement).blur === "function"
      ) {
        const preMut = drainConsumerMutations();
        (activeEl as HTMLElement).blur();
        const postMut = drainConsumerMutations();
        return preMut || postMut;
      }
      return false;
    }

    function cleanupDetached(root: HTMLElement): void {
      for (const [el, addedByRowCore] of quarantinedInert) {
        if (!root.contains(el)) {
          if (addedByRowCore) el.removeAttribute("inert");
          quarantinedInert.delete(el);
          inertAttempts.delete(el);
          exhaustedElements.delete(el);
        }
      }
      for (const [el, prev] of savedTabindex) {
        if (!root.contains(el)) {
          if (el.getAttribute("tabindex") === "-1") restoreTabindex(el, prev);
          savedTabindex.delete(el);
          inertAttempts.delete(el);
          exhaustedElements.delete(el);
        }
      }
      for (const el of elementRetries.keys()) {
        if (!root.contains(el)) {
          elementRetries.delete(el);
          inertAttempts.delete(el);
          exhaustedElements.delete(el);
        }
      }
    }

    function runFallbackFollowup(root: HTMLElement): void {
      if (observer) {
        recordOwnerMutations(observer.takeRecords());
      }
      syncing = true;
      try {
        let sawActionable = false;
        cleanupDetached(root);
        const current = root.querySelectorAll<Element>(CONTROL_SELECTOR);
        for (const el of current) {
          if (el === root || quarantinedInert.has(el) || exhaustedElements.has(el)) continue;
          const attr = el.getAttribute("tabindex");
          if (!savedTabindex.has(el) || attr !== "-1") {
            savedTabindex.set(el, attr);
          }
          if (attr !== "-1") {
            const retries = elementRetries.get(el) ?? 0;
            if (retries >= MAX_ELEMENT_RETRIES || (inertAttempts.get(el) ?? 0) > 0) {
              if (quarantineElement(el, root)) sawActionable = true;
            } else {
              elementRetries.set(el, retries + 1);
              if (drainConsumerMutations()) sawActionable = true;
              el.setAttribute("tabindex", "-1");
              if (drainConsumerMutations(el, "tabindex")) sawActionable = true;
            }
          }
        }
        if (blurActiveInside(root)) sawActionable = true;
        cleanupDetached(root);
        if (sawActionable && followUpSteps < MAX_FOLLOWUP_STEPS) {
          scheduleFallbackFollowup();
        } else {
          if (!sawActionable) {
            followUpSteps = 0;
          }
          if (pendingToken === null) {
            scheduleBurstReset();
          }
        }
      } finally {
        syncing = false;
      }
    }

    function scheduleFallbackFollowup(): void {
      if (pendingToken !== null || followUpSteps >= MAX_FOLLOWUP_STEPS) return;
      cancelBurstReset();
      followUpSteps += 1;
      const token = ++continuationToken;
      pendingToken = token;
      const timer: ReturnType<typeof setTimeout> = setTimeout(() => {
        if (pendingToken !== token) return;
        if (pendingTimer === timer) pendingTimer = null;
        pendingToken = null;
        if (!unmounted && props.disabled && rootRef.value) {
          runFallbackFollowup(rootRef.value);
        }
      }, 0);
      pendingTimer = timer;
    }

    function scheduleMicrotaskContinuation(): void {
      if (pendingToken !== null || microtaskStreak >= MAX_MICROTASK_STREAK) return;
      cancelBurstReset();
      microtaskStreak += 1;
      const token = ++continuationToken;
      pendingToken = token;
      queueMicrotask(() => {
        if (pendingToken !== token) return;
        pendingToken = null;
        if (!unmounted && props.disabled && rootRef.value) {
          syncDisabledControls(token);
        }
      });
    }

    function scheduleMacrotaskContinuation(): void {
      if (pendingToken !== null || macrotaskStreak >= MAX_MACROTASK_STREAK) return;
      macrotaskStreak += 1;
      const token = ++continuationToken;
      pendingToken = token;
      const timer: ReturnType<typeof setTimeout> = setTimeout(() => {
        if (pendingToken !== token) return;
        if (pendingTimer === timer) pendingTimer = null;
        pendingToken = null;
        if (!unmounted && props.disabled && rootRef.value) {
          syncDisabledControls(token);
        }
      }, 0);
      pendingTimer = timer;
    }

    function ensureObserving(root: HTMLElement): void {
      if (observer || typeof MutationObserver !== "function") return;
      observer = new MutationObserver((records) => {
        if (syncing || !props.disabled) return;
        recordOwnerMutations(records);
        if (!hasActionableMutations(records)) {
          if (pendingToken === null && settleTimer === null) {
            scheduleBurstReset();
          }
          return;
        }
        if (microtaskStreak >= MAX_MICROTASK_STREAK) {
          // Never write to the DOM synchronously or cancel an active quiet reset timer
          // when the microtask budget is exhausted; defer strictly across a macrotask boundary.
          if (pendingToken === null) {
            if (macrotaskStreak < MAX_MACROTASK_STREAK) {
              scheduleMacrotaskContinuation();
            } else {
              needsDeferredSync = true;
              if (settleTimer === null) scheduleBurstReset();
            }
          }
          return;
        }
        burstActivityId += 1;
        cancelBurstReset();
        microtaskStreak += 1;
        syncDisabledControls();
      });
      observer.observe(root, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["tabindex", "href", "contenteditable", "controls", "inert"],
      });
    }

    function syncDisabledControls(_fromContinuationToken?: number): void {
      const root = rootRef.value;
      if (!root) return;
      burstActivityId += 1;
      cancelBurstReset();
      if (observer) {
        recordOwnerMutations(observer.takeRecords());
      }
      syncing = true;
      try {
        if (!props.disabled) {
          cancelContinuation();
          detachTabTracking();
          stopObserving();
          for (const [el, addedByRowCore] of quarantinedInert) {
            if (addedByRowCore) el.removeAttribute("inert");
          }
          quarantinedInert.clear();
          inertAttempts = new WeakMap<Element, number>();
          exhaustedElements = new WeakSet<Element>();
          for (const [el, prev] of savedTabindex) {
            // Only restore when our "-1" suppression is still in place; if the owner wrote
            // a new value during the same render that enabled the row, preserve that value.
            if (el.getAttribute("tabindex") === "-1") {
              restoreTabindex(el, prev);
            }
          }
          savedTabindex.clear();
          return;
        }
        // Attach observer and Tab direction tracking BEFORE suppression writes and blur so synchronous
        // mutations from blur handlers or custom-element attributeChangedCallbacks are preserved and re-scanned.
        attachTabTracking(root);
        ensureObserving(root);
        let morePending = false;
        for (let pass = 0; pass < MAX_SYNC_PASSES; pass += 1) {
          let needsRescan = false;
          cleanupDetached(root);
          const current: Set<Element> = new Set(root.querySelectorAll<Element>(CONTROL_SELECTOR));
          for (const el of current) {
            if (el === root) continue;
            const attr = el.getAttribute("tabindex");
            if (!savedTabindex.has(el) || attr !== "-1") {
              savedTabindex.set(el, attr);
            }
            if (quarantinedInert.has(el) || exhaustedElements.has(el)) continue;
            if (attr !== "-1") {
              const retries = elementRetries.get(el) ?? 0;
              if (retries >= MAX_ELEMENT_RETRIES || (inertAttempts.get(el) ?? 0) > 0) {
                if (quarantineElement(el, root)) needsRescan = true;
                continue;
              }
              elementRetries.set(el, retries + 1);
              if (drainConsumerMutations()) needsRescan = true;
              el.setAttribute("tabindex", "-1");
              if (drainConsumerMutations(el, "tabindex")) needsRescan = true;
            }
          }
          if (blurActiveInside(root)) needsRescan = true;
          if (!needsRescan) {
            morePending = false;
            break;
          }
          morePending = true;
        }
        if (morePending) {
          if (pendingToken === null) {
            if (microtaskStreak < MAX_MICROTASK_STREAK) {
              scheduleMicrotaskContinuation();
            } else if (macrotaskStreak < MAX_MACROTASK_STREAK) {
              // Yield to the browser event loop so rendering, input, re-enable, or unmount can run,
              // and bound retries if a slotted control persistently resets tabindex.
              scheduleMacrotaskContinuation();
            } else {
              let sawFallbackMutation = quarantineRemainingControls(root);
              if (blurActiveInside(root)) sawFallbackMutation = true;
              cleanupDetached(root);
              if (sawFallbackMutation) {
                scheduleFallbackFollowup();
              } else {
                scheduleBurstReset();
              }
            }
          }
        } else if (pendingToken === null) {
          scheduleBurstReset();
        }
      } finally {
        syncing = false;
      }
    }

    function getSequentialTabIndex(el: Element): number {
      const tabAttr = el.getAttribute("tabindex");
      if (tabAttr !== null) {
        const parsed = Number.parseInt(tabAttr.trim(), 10);
        if (!Number.isNaN(parsed)) return parsed;
        return el.matches(NATIVELY_FOCUSABLE_SELECTOR) ? 0 : -1;
      }
      return el.matches(NATIVELY_FOCUSABLE_SELECTOR) ? 0 : -1;
    }

    function isFocusableCandidate(el: Element, root: HTMLElement): boolean {
      if (root.contains(el)) return false;
      if (typeof (el as HTMLElement).focus !== "function") return false;
      if (getSequentialTabIndex(el) < 0) return false;
      if (el.matches(":disabled, [inert], [inert] *, [hidden], [hidden] *")) return false;
      if (typeof getComputedStyle === "function") {
        const ownCs = getComputedStyle(el);
        if (ownCs.visibility === "hidden" || ownCs.visibility === "collapse") return false;
        let cur: Element | null = el;
        while (cur) {
          if (getComputedStyle(cur).display === "none") return false;
          cur = cur.parentElement;
        }
      }
      return true;
    }

    function compareSequentialOrder(
      a: { el: Element; tabIndex: number },
      b: { el: Element; tabIndex: number },
    ): number {
      const aPos = a.tabIndex > 0;
      const bPos = b.tabIndex > 0;
      if (aPos !== bPos) return aPos ? -1 : 1;
      if (aPos && bPos && a.tabIndex !== b.tabIndex) return a.tabIndex - b.tabIndex;
      if (a.el === b.el) return 0;
      const pos = a.el.compareDocumentPosition(b.el);
      if ((pos & 4) !== 0) return -1;
      if ((pos & 2) !== 0) return 1;
      return 0;
    }

    function findExternalFocusable(root: HTMLElement, target: Element, direction: 1 | -1): Element | null {
      const rootNode = root.getRootNode();
      const queryRoot: Document | ShadowRoot =
        (typeof Document !== "undefined" && rootNode instanceof Document) ||
        (typeof ShadowRoot !== "undefined" && rootNode instanceof ShadowRoot)
          ? rootNode
          : root.ownerDocument;
      const raw = queryRoot.querySelectorAll<Element>(EXTERNAL_FOCUSABLE_SELECTOR);
      const valid: Element[] = [];
      const radioGroups = new Map<HTMLFormElement | Document | ShadowRoot, Map<string, HTMLInputElement[]>>();

      for (const el of raw) {
        if (!isFocusableCandidate(el, root)) continue;
        valid.push(el);
        if (
          typeof HTMLInputElement !== "undefined" &&
          el instanceof HTMLInputElement &&
          el.type === "radio" &&
          el.name !== ""
        ) {
          const scope: HTMLFormElement | Document | ShadowRoot = el.form ?? queryRoot;
          let byName = radioGroups.get(scope);
          if (!byName) {
            byName = new Map<string, HTMLInputElement[]>();
            radioGroups.set(scope, byName);
          }
          let group = byName.get(el.name);
          if (!group) {
            group = [];
            byName.set(el.name, group);
          }
          group.push(el);
        }
      }

      const allowedRadios = new Set<HTMLInputElement>();
      for (const byName of radioGroups.values()) {
        for (const group of byName.values()) {
          const checked = group.find((radio) => radio.checked);
          if (checked) {
            allowedRadios.add(checked);
          } else if (group.length > 0) {
            allowedRadios.add(direction === 1 ? group[0] : group[group.length - 1]);
          }
        }
      }

      const items: Array<{ el: Element; tabIndex: number; isAnchor: boolean }> = [];
      for (const el of valid) {
        if (
          typeof HTMLInputElement !== "undefined" &&
          el instanceof HTMLInputElement &&
          el.type === "radio" &&
          el.name !== "" &&
          !allowedRadios.has(el)
        ) {
          continue;
        }
        items.push({ el, tabIndex: getSequentialTabIndex(el), isAnchor: false });
      }

      const targetTab = Math.max(0, getSequentialTabIndex(target));
      const anchor = { el: root as Element, tabIndex: targetTab, isAnchor: true };
      items.push(anchor);
      items.sort(compareSequentialOrder);

      const anchorIndex = items.indexOf(anchor);
      const nextIndex = anchorIndex + direction;
      if (nextIndex < 0 || nextIndex >= items.length) return null;
      return items[nextIndex].el;
    }

    function onDisabledFocusin(event: FocusEvent): void {
      if (!props.disabled) return;
      const root = rootRef.value;
      const target = event.target instanceof Element ? event.target : null;
      if (!root || !target || target === root) return;

      const activeTab = tabDirection;
      clearTabDirection();
      const targetTabAttr = target.getAttribute("tabindex");
      const targetNegTab =
        targetTabAttr !== null &&
        !Number.isNaN(Number.parseInt(targetTabAttr.trim(), 10)) &&
        Number.parseInt(targetTabAttr.trim(), 10) < 0;

      if (activeTab !== null && !targetNegTab) {
        const direction: 1 | -1 = activeTab === "forward" ? 1 : -1;
        const next = findExternalFocusable(root, target, direction);
        if (next) {
          (next as HTMLElement).focus();
          const rootNode = root.getRootNode();
          const activeRoot: Document | ShadowRoot =
            "activeElement" in rootNode ? (rootNode as Document | ShadowRoot) : root.ownerDocument;
          if (root.contains(activeRoot.activeElement) && typeof (target as HTMLElement).blur === "function") {
            (target as HTMLElement).blur();
          }
          return;
        }
      }

      if (typeof (target as HTMLElement).blur === "function") {
        (target as HTMLElement).blur();
      }
    }

    function onDisabledBlock(event: Event): void {
      if (!props.disabled) return;
      if (event.type === "keydown" && (event as KeyboardEvent).key === "Tab") return;
      event.preventDefault();
      event.stopPropagation();
    }

    onMounted(() => syncDisabledControls());
    onUpdated(() => {
      if (!hadActions && rowActions.expanded.value) rowActions.collapse();
      syncDisabledControls();
    });
    onBeforeUnmount(() => {
      unmounted = true;
      cancelContinuation();
      detachTabTracking();
      if (observer) {
        recordOwnerMutations(observer.takeRecords());
      }
      stopObserving();
      syncing = true;
      for (const [el, addedByRowCore] of quarantinedInert) {
        if (addedByRowCore) el.removeAttribute("inert");
      }
      quarantinedInert.clear();
      inertAttempts = new WeakMap<Element, number>();
      exhaustedElements = new WeakSet<Element>();
      for (const [el, prev] of savedTabindex) {
        if (el.getAttribute("tabindex") === "-1") restoreTabindex(el, prev);
      }
      savedTabindex.clear();
      syncing = false;
    });

    function onActionClick(event: MouseEvent): void {
      if (props.disabled) {
        event.preventDefault();
        return;
      }
      emit("activate", event);
      emit("select");
    }

    return () => {
      const link = props.href ? linkAttrs(props.href) : null;
      const actionable = Boolean(props.interactive || link || props.hasActivate);
      const actionsNodes = slots.actions?.();
      const hasActions = hasRenderableVNodes(actionsNodes);
      hadActions = hasActions;

      const phone = rowActions.phone.value;
      const expanded = hasActions && rowActions.expanded.value;
      const showMoreToggle = phone && hasActions;
      const showActions = hasActions && (!phone || expanded);

      const kindClass = props.kind === "activity" ? "j3-activity-row" : "j3-list-row";
      const cmpName = props.kind === "activity" ? "J3ActivityRow" : "J3ListRow";
      const actionLabel = props.title || props.meta || "Open item";
      const moreLabel = `Actions for ${props.title || "row"}`;
      const formattedValue =
        props.value === undefined || props.value === ""
          ? undefined
          : typeof props.value === "number"
            ? textOf(props.value, config.value.locale)
            : props.value;
      const hasCount = props.count != null && Number.isFinite(props.count) && props.count !== 0;

      const forwardedAria: Record<string, unknown> = {};
      if (attrs["aria-expanded"] !== undefined) forwardedAria["aria-expanded"] = attrs["aria-expanded"];
      if (attrs["aria-controls"] !== undefined) forwardedAria["aria-controls"] = attrs["aria-controls"];
      const actionCurrent = props.active ? (attrs["aria-current"] ?? "true") : attrs["aria-current"];

      const leading = slots.leading
        ? slots.leading()
        : props.state
          ? h(
              J3Status,
              props.selectable !== undefined
                ? { state: props.state, selectable: props.selectable }
                : { state: props.state },
            )
          : null;

      const content = h("div", { class: "j3-row-content" }, [
        slots.default ? slots.default() : h("strong", props.title),
        slots.meta ? slots.meta() : props.meta ? h("small", props.meta) : null,
        props.detail ? h("span", props.detail) : null,
      ]);

      const trailing = slots.trailing
        ? slots.trailing()
        : h("div", { class: "j3-end" }, [
            formattedValue !== undefined ? formattedValue : null,
            props.time ? h("small", props.time) : null,
            hasCount
              ? h(
                  J3Badge,
                  props.selectable !== undefined
                    ? { label: props.count, selectable: props.selectable }
                    : { label: props.count },
                )
              : null,
          ]);

      const action = actionable
        ? link
          ? h("a", {
              class: ["j3-row-action", { "j3-row-action--external": !props.disabled && link.external }],
              href: props.disabled ? undefined : link.href,
              target: props.disabled ? undefined : link.target,
              rel: props.disabled ? undefined : link.rel,
              role: props.disabled ? "link" : undefined,
              "aria-disabled": props.disabled ? "true" : undefined,
              "aria-label": actionLabel,
              "aria-current": actionCurrent,
              ...forwardedAria,
              onClick: onActionClick,
            })
          : h("button", {
              class: "j3-row-action",
              type: "button",
              disabled: props.disabled,
              "aria-label": actionLabel,
              "aria-current": actionCurrent,
              ...forwardedAria,
              onClick: onActionClick,
            })
        : null;

      const moreToggle = showMoreToggle
        ? h(
            J3Button,
            {
              class: "j3-row-more",
              variant: "tertiary",
              "aria-label": moreLabel,
              "aria-expanded": String(expanded),
              disabled: props.disabled,
              onClick: rowActions.toggle,
            },
            { icon: moreIcon },
          )
        : null;

      const actionsEl = showActions
        ? h("div", { class: "j3-row-actions", inert: props.disabled ? true : undefined }, actionsNodes)
        : null;

      return h(
        "div",
        {
          ref: rootRef,
          class: [
            "j3-data-row",
            kindClass,
            {
              [`${kindClass}--active`]: props.active,
              [`${kindClass}--unread`]: props.unread,
              "j3-row-has-action": actionable,
            },
          ],
          "data-j3-cmp": cmpName,
          "data-j3-selectable": String(selectable.value),
          "aria-disabled": props.disabled ? "true" : undefined,
          "aria-current": props.active && !actionable ? "true" : undefined,
          onTouchstart: !props.disabled && hasActions ? rowActions.onTouchstart : undefined,
          onTouchend: !props.disabled && hasActions ? rowActions.onTouchend : undefined,
          onTouchcancel: rowActions.onTouchcancel,
          onFocusinCapture: props.disabled ? onDisabledFocusin : undefined,
          onClickCapture: props.disabled ? onDisabledBlock : undefined,
          onKeydownCapture: props.disabled ? onDisabledBlock : undefined,
        },
        [leading, content, trailing, action, moreToggle, actionsEl],
      );
    };
  },
});
</script>
