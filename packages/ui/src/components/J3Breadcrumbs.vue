<script lang="ts">
import { defineComponent, h, onBeforeUnmount, onMounted, ref, type PropType, type SlotsType, type VNode, type VNodeChild } from "vue";
import J3Icon from "./J3Icon.vue";
import J3IconButton from "./J3IconButton.vue";
import J3Menu from "./J3Menu.vue";
import { useSelectable, type J3Selectable } from "../config";
import { externalLinkChildren } from "../primitives/external-link";
import { routeLink } from "../primitives/route-link";
import type { J3MenuItem } from "../metadata/menu";
import {
  BREADCRUMBS, breadcrumbHidden, breadcrumbLabel, type J3BreadcrumbItem, type J3BreadcrumbsSlots,
} from "../metadata/breadcrumbs";

export type { J3BreadcrumbItem, J3BreadcrumbsProps, J3BreadcrumbsSlots, J3RouteLocation } from "../metadata/breadcrumbs";

const EXTERNAL_CLASSES = { arrow: "j3-breadcrumbs-out", srOnly: "j3-breadcrumbs-sr-only" };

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
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: undefined },
  },
  emits: { select: (item: J3BreadcrumbItem) => item !== undefined },
  slots: Object as SlotsType<J3BreadcrumbsSlots>,
  setup(props, { emit, slots }) {
    const selectable = useSelectable("chrome", () => props.selectable);
    const coarse = useCoarsePointer();

    const separator = () => h(J3Icon, { class: "j3-breadcrumbs-separator", name: BREADCRUMBS.separator, size: BREADCRUMBS.separatorSize });
    const linkChildren = (content: VNodeChild, external: boolean) => externalLinkChildren(content, external, EXTERNAL_CLASSES);

    /** A level: a link when its destination is allowed, else plain text; the current page is never a link. */
    const level = (item: J3BreadcrumbItem, current: boolean) => {
      const content = (slots.item?.({ item }) as VNode[] | undefined) ?? breadcrumbLabel(item);
      const entry = typeof item === "object" ? item : undefined;
      const link = current ? null : routeLink(entry?.to, entry?.href);
      const onClick = (event: MouseEvent) => {
        // A link opened in a new tab or window stays native and changes nothing here.
        if (link && (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button)) return;
        link?.onClick?.(event);
        emit("select", item);
      };
      if (current) return h("span", { class: "j3-breadcrumbs-current", "aria-current": "page", onClick }, content);
      if (!link) return h("span", { class: "j3-breadcrumbs-text", onClick }, content);
      const external = link.target === "_blank";
      return h("a", {
        class: ["j3-breadcrumbs-link", { "j3-breadcrumbs-link--external": external }], href: link.href,
        target: link.target, rel: link.rel, onClick,
      }, linkChildren(content, external));
    };

    /** v1.38's three dots, the drawing J3AppBar's More button has. */
    const dots = () => h("svg", {
      class: "j3-breadcrumbs-dots", width: 18, height: 18, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": 1.35, "aria-hidden": "true", focusable: "false",
    }, [3.5, 8, 12.5].map(cx => h("circle", { cx, cy: 8, r: 1.1 })));

    // J3Menu reports the row first, then its click reaches the menu's root: only the click tells a plain press, which
    // may go through the router, from one that opens a new tab. Kept across renders, which can come between the two.
    let picked: { entry: J3BreadcrumbItem; link: ReturnType<typeof routeLink> } | undefined;

    /** Collapsed levels: one "…" button that opens a menu of them, in path order. */
    const more = (item: J3BreadcrumbItem, hidden: readonly J3BreadcrumbItem[]) => {
      const label = breadcrumbLabel(item) || BREADCRUMBS.more(hidden.length);
      const links = hidden.map(entry => typeof entry === "object" ? routeLink(entry.to, entry.href) : null);
      return h(J3Menu, {
        class: "j3-breadcrumbs-more", label, selectable: props.selectable,
        items: hidden.map((entry, value) => ({ label: breadcrumbLabel(entry), value, ...(links[value] && { href: links[value].href }) })),
        onSelect: (row: J3MenuItem) => {
          const index = Number(row.value);
          picked = { entry: hidden[index]!, link: links[index] ?? null };
        },
        onClick: (event: MouseEvent) => {
          if (!picked) return;
          const { entry, link } = picked;
          picked = undefined;
          if (link && (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button)) return;
          link?.onClick?.(event);
          emit("select", entry);
        },
      }, {
        default: ({ toggle, open, controls }: { toggle: () => void; open: boolean; controls: string | undefined }) => h(J3IconButton, {
          label, selectable: props.selectable, "aria-haspopup": "menu", "aria-expanded": String(open), "aria-controls": controls, onClick: toggle,
        }, { icon: dots }),
      });
    };

    /**
     * On a coarse pointer v1.38 shows only the parent level visually; the current page stays in the landmark visually
     * hidden so assistive technology still finds aria-current="page". Both render through the item slot when given.
     */
    const parentEntries = (items: readonly J3BreadcrumbItem[]) => {
      const before = items.at(-2)!;
      const item = breadcrumbHidden(before)?.at(-1) ?? before;
      const current = items.at(-1)!;
      const entry = typeof item === "object" ? item : undefined;
      const link = routeLink(entry?.to, entry?.href);
      const content = (slots.item?.({ item }) as VNode[] | undefined) ?? breadcrumbLabel(item);
      const onClick = (event: MouseEvent) => {
        if (link && (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button)) return;
        link?.onClick?.(event);
        emit("select", item);
      };
      const external = link?.target === "_blank";
      return [
        h("li", { class: "j3-breadcrumbs-item j3-breadcrumbs-parent-item" }, [link
          ? h("a", {
            class: ["j3-breadcrumbs-link", { "j3-breadcrumbs-link--external": external }], href: link.href,
            target: link.target, rel: link.rel, onClick,
          }, linkChildren(content, external))
          : h("button", { type: "button", class: "j3-breadcrumbs-parent", onClick }, content)]),
        h("li", { class: "j3-breadcrumbs-item j3-breadcrumbs-sr-only" }, [level(current, true)]),
      ];
    };

    return () => {
      // An empty hidden list has no level to show; the last item is the current page and always stays.
      const items = (props.items ?? []).filter((item, index, all) => index === all.length - 1 || breadcrumbHidden(item)?.length !== 0);
      const phone = coarse.value && items.length > 1;
      const entries = phone ? parentEntries(items) : items.map((item, index) => {
        const last = index === items.length - 1;
        // As in v1.38, an item slot draws every item itself. The current page is never collapsed.
        const hidden = last || slots.item ? undefined : breadcrumbHidden(item);
        // The chevron ends its level's item, so a wrapped line ends with it, as v1.38's flat row wraps.
        return h("li", { class: "j3-breadcrumbs-item" }, [
          hidden ? more(item, hidden) : level(item, last),
          last ? null : separator(),
        ].filter(child => child != null));
      });
      return h("nav", {
        class: "j3-breadcrumbs", "aria-label": BREADCRUMBS.label, "data-j3-cmp": "J3Breadcrumbs", "data-j3-selectable": String(selectable.value),
      }, [h("ol", { class: "j3-breadcrumbs-list" }, entries)]);
    };
  },
});
</script>
