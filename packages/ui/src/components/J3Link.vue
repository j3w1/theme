<script lang="ts">
import { defineComponent, h, mergeProps, useId, warn, type PropType } from "vue";
import { useSelectable, type J3Selectable } from "../config";
import { EXTERNAL_LINK_SUFFIX, externalLinkArrow } from "../primitives/external-link";
import { routeLink, type J3RouteLocation } from "../primitives/route-link";

import type { J3LinkVariant } from "../metadata/link";

export type { J3LinkProps, J3LinkVariant, J3RouteLocation } from "../metadata/link";

// The attributes J3Link reads or decides itself.
const managed = new Set(["href", "download", "tabindex", "target", "rel", "role", "title", "aria-label", "aria-labelledby", "aria-describedby",
  "aria-description", "aria-disabled"]);

// Vue hands a component :name.attr as "^name" and :name.prop as ".name" and drops the prefix only in the DOM, so every
// spelling of a managed attribute is read and forwarded under its one DOM name.
function domAttrs(attrs: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(attrs).map(([key, value]) => {
    const name = key.replace(/^[.^]/, "").replace(/^aria(?=[A-Z])/, "aria-").toLowerCase();
    return [managed.has(name) ? name : key, value];
  }));
}

// v1.38's J3Link (layout.js): the label sits in an ink span that carries the hairline underline, so the underline
// stops at the text; an external link ends in a ↗ mark (hidden from assistive technology) and a hidden
// "(opens in a new tab)". A refused destination renders the label as plain text. A render function, so the server
// markup has no comments for unset parts.
export default /* @__PURE__ */ defineComponent({
  name: "J3Link",
  inheritAttrs: false,
  props: {
    href: { type: String, default: undefined },
    to: { type: [String, Object] as PropType<J3RouteLocation>, default: undefined },
    label: { type: String, default: undefined },
    variant: { type: String as PropType<J3LinkVariant>, default: "default" },
    external: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: undefined },
  },
  emits: { click: (event: MouseEvent) => event instanceof Event },
  setup(props, { slots, emit, attrs }) {
    const noteId = useId();
    let warnedDownload = false;
    const selectable = useSelectable("content", () => props.selectable);

    return () => {
      // href wins over to; with $router on the app, to resolves through it and a plain left click calls router.push
      // (route-link.ts, shared with J3Breadcrumbs). Read in the render, where the instance's router is in reach.
      const forwarded = domAttrs(attrs);
      const wanted = forwarded.download;
      delete forwarded.download;
      delete forwarded.href;
      if (props.disabled) delete forwarded.tabindex;
      const link = routeLink(props.to, props.href);
      const text = slots.default?.() ?? props.label ?? "";
      const flag = String(selectable.value);
      if (!link && !props.disabled) return h("span", mergeProps(forwarded, { class: "j3-link j3-link--plain", "data-j3-selectable": flag }), text);
      // Browsers honour download on the page's own origin only, so it applies to a destination with no scheme. Such a
      // link saves the file where it is: no router, no target and no new-tab note.
      const asked = !props.disabled && wanted != null && wanted !== false;
      const local = !/^[a-z][a-z0-9+.-]*:/i.test(link?.href ?? "");
      const download = asked && local;
      if (asked && !local && !warnedDownload) {
        warn("J3Link ignores download on an absolute address, as browsers do for another origin. Use a relative one.");
        warnedDownload = true;
      }
      if (download) delete forwarded.target;
      // Resolve attributes once so fallthrough cannot undo the announced target.
      const target = props.disabled || download ? undefined : forwarded.target ?? (props.external ? "_blank" : link?.target);
      const context = String(target ?? "").toLowerCase();
      const external = context === "_blank";
      const rel = forwarded.rel ?? (external ? "noopener noreferrer" : undefined);
      const native = download || (context !== "" && context !== "_self")
        || String(rel ?? "").toLowerCase().split(/\s+/).includes("external");
      // When an explicit name replaces the link contents, expose the note as a description.
      const describe = external && ["aria-label", "aria-labelledby"].some(key => String(forwarded[key] ?? "").trim());
      const priorDescription = String(forwarded["aria-describedby"] ?? "").trim();
      const fallback = describe && !priorDescription
        ? String(forwarded["aria-description"] ?? "").trim() || String(forwarded.title ?? "").trim()
        : "";
      const describedBy = describe
        ? [priorDescription, noteId].filter(Boolean).join(" ")
        : forwarded["aria-describedby"];
      function onClick(event: MouseEvent): void {
        if (props.disabled) {
          event.preventDefault();
          return;
        }
        emit("click", event);
        if (!native) link?.onClick?.(event);
      }
      const children = [
        h("span", { class: "j3-link-label" }, [h("span", { class: "j3-link-ink" }, text)]),
        external ? externalLinkArrow("j3-link-out") : null,
        external ? h("span", { class: "j3-link-sr", id: describe ? noteId : undefined, "aria-hidden": describe ? "true" : undefined }, fallback + EXTERNAL_LINK_SUFFIX) : null,
      ].filter(child => child != null);
      const navigation = props.variant === "navigation";
      // A disabled link keeps its place and look but has no destination, so it takes no focus and does nothing.
      return h("a", mergeProps(forwarded, {
        class: ["j3-link", { "j3-link--navigation": navigation, "j3-link--external": external, "j3-link--disabled": props.disabled }],
        "data-j3-selectable": flag,
        href: props.disabled ? undefined : link?.href,
        download: download ? (wanted === true ? "" : wanted) : undefined,
        role: props.disabled ? "link" : forwarded.role,
        "aria-disabled": props.disabled ? "true" : forwarded["aria-disabled"],
        "aria-describedby": describedBy,
        target,
        rel,
        onClick,
      }), children);
    };
  },
});
</script>
