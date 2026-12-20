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
    let observer: MutationObserver | null = null;
    let syncing = false;
    let continuationToken = 0;
    let pendingToken: number | null = null;
    let pendingTimer: ReturnType<typeof setTimeout> | null = null;
    let settleTimer: ReturnType<typeof setTimeout> | null = null;
    let burstActivityId = 0;
    let microtaskStreak = 0;
    let macrotaskStreak = 0;
    let unmounted = false;

    const MAX_SYNC_PASSES = 8;
    const MAX_MICROTASK_STREAK = 4;
    const MAX_MACROTASK_STREAK = 2;
    const MAX_ELEMENT_RETRIES = 4;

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
        microtaskStreak = 0;
        macrotaskStreak = 0;
        elementRetries.clear();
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
      elementRetries.clear();
    }
    let hadActions = false;

    const CONTROL_SELECTOR =
      'button:not(.j3-row-action):not(.j3-row-more), input, select, textarea, a[href]:not(.j3-row-action), summary, area[href], audio[controls], video[controls], iframe, object, embed, [tabindex]:not([tabindex="-1"]), [contenteditable]:not([contenteditable="false"])';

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
        }
      }
    }

    function recordOwnerMutations(records: readonly MutationRecord[]): void {
      for (const rec of records) {
        recordOwnerMutation(rec);
      }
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
        hasConsumerMutation = true;
        recordOwnerMutation(rec);
      }
      return hasConsumerMutation;
    }

    function quarantineElement(el: Element, root: HTMLElement): boolean {
      if (el === root || quarantinedInert.has(el)) return false;
      if (el.hasAttribute("inert") || (el as HTMLElement).inert === true) {
        quarantinedInert.set(el, false);
        return false;
      }
      const preMut = drainConsumerMutations();
      el.setAttribute("inert", "");
      quarantinedInert.set(el, true);
      const postMut = drainConsumerMutations(el, "inert");
      return preMut || postMut;
    }

    function quarantineRemainingControls(root: HTMLElement): void {
      const current = root.querySelectorAll<Element>(CONTROL_SELECTOR);
      for (const el of current) {
        if (el === root || quarantinedInert.has(el)) continue;
        const attr = el.getAttribute("tabindex");
        if (!savedTabindex.has(el) || attr !== "-1") {
          savedTabindex.set(el, attr);
        }
        if (attr !== "-1") {
          quarantineElement(el, root);
        }
      }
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
        }
      }
      for (const [el, prev] of savedTabindex) {
        if (!root.contains(el)) {
          if (el.getAttribute("tabindex") === "-1") restoreTabindex(el, prev);
          savedTabindex.delete(el);
        }
      }
      for (const el of elementRetries.keys()) {
        if (!root.contains(el)) {
          elementRetries.delete(el);
        }
      }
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
      cancelBurstReset();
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
        burstActivityId += 1;
        cancelBurstReset();
        recordOwnerMutations(records);
        if (microtaskStreak >= MAX_MICROTASK_STREAK) {
          let hasNonQuarantinedWork = false;
          syncing = true;
          try {
            cleanupDetached(root);
            for (const rec of records) {
              if (
                rec.type === "attributes" &&
                rec.attributeName === "tabindex" &&
                rec.target instanceof Element &&
                rec.target !== root &&
                root.contains(rec.target) &&
                rec.target.getAttribute("tabindex") !== "-1" &&
                rec.target.matches(CONTROL_SELECTOR) &&
                (elementRetries.get(rec.target) ?? 0) >= MAX_ELEMENT_RETRIES
              ) {
                if (quarantineElement(rec.target, root)) hasNonQuarantinedWork = true;
              } else if (
                !(
                  rec.type === "attributes" &&
                  (rec.attributeName === "inert" || rec.attributeName === "tabindex") &&
                  rec.target instanceof Element &&
                  quarantinedInert.has(rec.target)
                )
              ) {
                hasNonQuarantinedWork = true;
              }
            }
            if (blurActiveInside(root)) hasNonQuarantinedWork = true;
          } finally {
            syncing = false;
          }
          if (!hasNonQuarantinedWork) {
            if (pendingToken === null) scheduleBurstReset();
            return;
          }
          if (pendingToken !== null) return;
          if (macrotaskStreak < MAX_MACROTASK_STREAK) {
            // Yield to a single macrotask rather than running another synchronous/microtask scan.
            scheduleMacrotaskContinuation();
          } else {
            syncing = true;
            try {
              quarantineRemainingControls(root);
              blurActiveInside(root);
            } finally {
              syncing = false;
            }
            scheduleBurstReset();
          }
          return;
        }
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
          stopObserving();
          for (const [el, addedByRowCore] of quarantinedInert) {
            if (addedByRowCore) el.removeAttribute("inert");
          }
          quarantinedInert.clear();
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
        // Attach observer BEFORE suppression writes and blur so synchronous mutations from
        // blur handlers or custom-element attributeChangedCallbacks are preserved and re-scanned.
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
            if (quarantinedInert.has(el)) continue;
            if (attr !== "-1") {
              const retries = elementRetries.get(el) ?? 0;
              if (retries >= MAX_ELEMENT_RETRIES) {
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
              quarantineRemainingControls(root);
              blurActiveInside(root);
              scheduleBurstReset();
            }
          }
        } else if (pendingToken === null) {
          scheduleBurstReset();
        }
      } finally {
        syncing = false;
      }
    }

    function onDisabledFocusin(event: FocusEvent): void {
      if (!props.disabled) return;
      const target = event.target as HTMLElement | null;
      if (target && target !== rootRef.value && typeof target.blur === "function") {
        target.blur();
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
      if (observer) {
        recordOwnerMutations(observer.takeRecords());
      }
      stopObserving();
      syncing = true;
      for (const [el, addedByRowCore] of quarantinedInert) {
        if (addedByRowCore) el.removeAttribute("inert");
      }
      quarantinedInert.clear();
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
