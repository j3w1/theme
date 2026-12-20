<script lang="ts">
import { defineComponent, h, onBeforeUnmount, type PropType } from "vue";
import { useSelectable, type J3Selectable } from "../config";
import { externalLinkChildren } from "../primitives/external-link";
import { linkAttrs } from "../primitives/url";
import { SKIP_LINK_HREF, SKIP_LINK_LABEL } from "../metadata/skip-link";

export type { J3SkipLinkProps } from "../metadata/skip-link";

const EXTERNAL_CLASSES = { arrow: "j3-skip-link-out", srOnly: "j3-skip-link-sr-only" };

/** The element a same-page link points at, in the link's own document or shadow root, else null. */
function destination(link: HTMLAnchorElement, href: string): HTMLElement | null {
  if (!href.startsWith("#") || href.length < 2) return null;
  let id = href.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    // A malformed escape is looked up as written, as browsers do.
  }
  const root = link.getRootNode() as Document | ShadowRoot;
  const found = typeof root.getElementById === "function" ? root.getElementById(id) : null;
  return found instanceof HTMLElement ? found : null;
}

/**
 * Moves focus to the target as well as scrolling to it, so the next Tab continues from there. A target that takes no
 * focus of its own gets tabindex -1 until it loses focus again (v1.38's route focus, route-focus.js focusDestination).
 * The ring stays off the target: it is a programmatic focus target, not a control.
 */
function focusTarget(target: HTMLElement): void {
  if (!target.hasAttribute("tabindex") && target.tabIndex < 0) {
    target.tabIndex = -1;
    target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
  }
  target.focus({ focusVisible: false } as FocusOptions);
}

// A render function rather than a template, so the server renders exactly the anchor and nothing around it.
export default /* @__PURE__ */ defineComponent({
  name: "J3SkipLink",
  props: {
    href: { type: String, default: SKIP_LINK_HREF },
    label: { type: String, default: SKIP_LINK_LABEL },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: undefined },
  },
  emits: { click: (event: MouseEvent) => event instanceof Event },
  setup(props, { emit }) {
    const selectable = useSelectable("chrome", () => props.selectable);
    const timers = new Set<ReturnType<typeof setTimeout>>();
    onBeforeUnmount(() => {
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
    });

    function onClick(event: MouseEvent): void {
      emit("click", event);
      // A consumer's @click.prevent cancels navigation; a modified click opens the link elsewhere. In either case focus stays.
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.currentTarget as HTMLAnchorElement;
      const href = link.getAttribute("href") ?? "";
      // Decide in a task scheduled after click dispatch finishes so any ancestor or delegated Window listener
      // that cancels the event (in any listener order, across microtask checkpoints) prevents focus from moving.
      const timer = setTimeout(() => {
        timers.delete(timer);
        if (event.defaultPrevented) return;
        const target = destination(link, href);
        // The browser still follows the link: the address gets the fragment and the page scrolls to the target.
        if (target) focusTarget(target);
      }, 0);
      timers.add(timer);
    }

    return () => {
      const text = props.label || SKIP_LINK_LABEL;
      const link = linkAttrs(props.href || SKIP_LINK_HREF);
      const common = { "data-j3-cmp": "J3SkipLink", "data-j3-selectable": String(selectable.value) };
      // A refused destination (javascript:, data: and the like) renders the text without a link, as v1.38 does.
      if (!link) return h("span", { class: ["j3-skip-link", "j3-skip-link--plain"], ...common }, text);
      return h("a", {
        class: ["j3-skip-link", { "j3-skip-link--external": link.external }],
        href: link.href,
        target: link.external ? "_blank" : undefined,
        rel: link.external ? "noopener noreferrer" : undefined,
        ...common,
        onClick,
      }, externalLinkChildren(text, link.external, EXTERNAL_CLASSES));
    };
  },
});
</script>
