<script lang="ts">
import { defineComponent, h, onBeforeUnmount, onMounted, ref, type PropType, type VNodeChild } from "vue";
import J3Button from "./J3Button.vue";
import J3Icon from "./J3Icon.vue";
import { useSelectable, type J3Selectable } from "../config";
import { linkAttrs } from "../primitives/url";
import {
  BREADCRUMBS, breadcrumbHidden, breadcrumbLabel, breadcrumbMoreLabel, breadcrumbsDefaults, type J3BreadcrumbItem,
} from "../metadata/breadcrumbs";

export type { J3BreadcrumbItem, J3BreadcrumbsProps } from "../metadata/breadcrumbs";

// v1.38's collapse glyph (the "more" icon): three dots in a 16-unit box.
const dots = () => h("svg", {
  class: "j3-breadcrumbs-more-glyph", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": 1.35,
  "stroke-linejoin": "round", "stroke-linecap": "round", "aria-hidden": "true", focusable: "false",
}, [3.5, 8, 12.5].map(cx => h("circle", { cx, cy: 8, r: 1.1 })));

/** True on a coarse pointer once mounted (v1.38 mobile.js isPhone); false on the server, so hydration matches. */
function useCoarsePointer() {
  const coarse = ref(false);
  let query: MediaQueryList | null = null;
  const refresh = () => { coarse.value = !!query?.matches; };
  onMounted(() => {
    query = typeof matchMedia === "function" ? matchMedia("(pointer: coarse)") : null;
    refresh();
    query?.addEventListener?.("change", refresh);
  });
  onBeforeUnmount(() => query?.removeEventListener?.("change", refresh));
  return coarse;
}

// A render function rather than a template: a template's v-if leaves comments in server-rendered markup.
export default /* @__PURE__ */ defineComponent({
  name: "J3Breadcrumbs",
  props: {
    items: { type: Array as PropType<readonly J3BreadcrumbItem[]>, required: true },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: breadcrumbsDefaults.selectable },
  },
  emits: { select: (item: J3BreadcrumbItem) => item !== undefined },
  setup(props, { emit, slots }) {
    const selectable = useSelectable("chrome", () => props.selectable);
    const coarse = useCoarsePointer();

    const separator = () => h(J3Icon, { class: "j3-breadcrumbs-separator", name: BREADCRUMBS.separator, size: BREADCRUMBS.separatorSize });

    /** A level: a link when its destination is allowed, else plain text; the current page is never a link. */
    const level = (item: J3BreadcrumbItem, current: boolean) => {
      const content: VNodeChild = slots.item?.({ item }) ?? breadcrumbLabel(item);
      const onClick = () => emit("select", item);
      const link = current ? null : linkAttrs(typeof item === "object" ? item.href : undefined);
      if (current) return h("span", { class: "j3-breadcrumbs-current", "aria-current": "page", onClick }, content);
      if (!link) return h("span", { class: "j3-breadcrumbs-text", onClick }, content);
      return h("a", {
        class: ["j3-breadcrumbs-link", { "j3-breadcrumbs-link--external": link.external }], href: link.href,
        target: link.external ? "_blank" : undefined, rel: link.external ? "noopener noreferrer" : undefined, onClick,
      }, content);
    };

    /**
     * The collapsed middle levels: v1.38 draws a ghost icon-only J3Button (the three-dot glyph, 24 px square) that opens
     * a J3Menu of the hidden levels. The menu arrives with J3Menu (C2-12), so the button is drawn and named but opens
     * nothing yet, and it claims no popup until it has one.
     */
    const more = (item: J3BreadcrumbItem) =>
      h(J3Button, { class: "j3-breadcrumbs-more", variant: "tertiary", "aria-label": breadcrumbMoreLabel(item) }, { icon: dots });

    /** On a coarse pointer v1.38 shows only the parent level: the last hidden level when the parent is collapsed. */
    const parent = (items: readonly J3BreadcrumbItem[]) => {
      const item = items.at(-2)!;
      const shown = breadcrumbHidden(item)?.at(-1) ?? item;
      const link = linkAttrs(typeof shown === "object" ? shown.href : undefined);
      const content: VNodeChild = breadcrumbLabel(shown);
      const onClick = () => emit("select", shown);
      return h("li", { class: "j3-breadcrumbs-item j3-breadcrumbs-parent-item" }, [link
        ? h("a", {
          class: ["j3-breadcrumbs-link", { "j3-breadcrumbs-link--external": link.external }], href: link.href,
          target: link.external ? "_blank" : undefined, rel: link.external ? "noopener noreferrer" : undefined, onClick,
        }, content)
        : h("button", { type: "button", class: "j3-breadcrumbs-parent", onClick }, content)]);
    };

    return () => {
      const items = props.items ?? [];
      const phone = coarse.value && items.length > 1;
      // A trail with the collapse button centres its levels on the button's 24 px line (v1.38 .j3-crumbs:has(.crumb-more)).
      const collapsed = !phone && !slots.item && items.some(item => breadcrumbHidden(item));
      const entries = phone ? [parent(items)] : items.map((item, index) => {
        const hidden = !slots.item && breadcrumbHidden(item);
        const last = index === items.length - 1;
        // The chevron ends its level's item, so a wrapped line ends with it, as v1.38's flat row wraps.
        return h("li", { class: "j3-breadcrumbs-item" }, [
          hidden ? more(item) : level(item, last),
          last ? null : separator(),
        ].filter(child => child != null));
      });
      return h("nav", {
        class: "j3-breadcrumbs", "aria-label": BREADCRUMBS.label, "data-j3-selectable": String(selectable.value),
      }, [h("ol", { class: ["j3-breadcrumbs-list", { "j3-breadcrumbs-list--collapsed": collapsed }] }, entries)]);
    };
  },
});
</script>
