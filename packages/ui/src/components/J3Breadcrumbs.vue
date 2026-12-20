<script lang="ts">
import { defineComponent, h, onBeforeUnmount, onMounted, ref, type PropType, type VNodeChild } from "vue";
import J3Icon from "./J3Icon.vue";
import { useSelectable, type J3Selectable } from "../config";
import { linkAttrs } from "../primitives/url";
import {
  BREADCRUMBS, breadcrumbLabel, breadcrumbsDefaults, type J3BreadcrumbItem,
} from "../metadata/breadcrumbs";

export type { J3BreadcrumbItem, J3BreadcrumbsProps } from "../metadata/breadcrumbs";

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
// Collapsed middle levels are held and arrive with J3Menu (C2-12); until then the full trail renders.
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
     * On a coarse pointer v1.38 shows only the parent level visually; the current page stays in the landmark visually
     * hidden so assistive technology still finds aria-current="page". Both render through the item slot when given.
     */
    const parentEntries = (items: readonly J3BreadcrumbItem[]) => {
      const item = items.at(-2)!;
      const current = items.at(-1)!;
      const link = linkAttrs(typeof item === "object" ? item.href : undefined);
      const content: VNodeChild = slots.item?.({ item }) ?? breadcrumbLabel(item);
      const onClick = () => emit("select", item);
      return [
        h("li", { class: "j3-breadcrumbs-item j3-breadcrumbs-parent-item" }, [link
          ? h("a", {
            class: ["j3-breadcrumbs-link", { "j3-breadcrumbs-link--external": link.external }], href: link.href,
            target: link.external ? "_blank" : undefined, rel: link.external ? "noopener noreferrer" : undefined, onClick,
          }, content)
          : h("button", { type: "button", class: "j3-breadcrumbs-parent", onClick }, content)]),
        h("li", { class: "j3-breadcrumbs-item j3-breadcrumbs-sr-only" }, [level(current, true)]),
      ];
    };

    return () => {
      const items = props.items ?? [];
      const phone = coarse.value && items.length > 1;
      const entries = phone ? parentEntries(items) : items.map((item, index) => {
        const last = index === items.length - 1;
        // The chevron ends its level's item, so a wrapped line ends with it, as v1.38's flat row wraps.
        return h("li", { class: "j3-breadcrumbs-item" }, [
          level(item, last),
          last ? null : separator(),
        ].filter(child => child != null));
      });
      return h("nav", {
        class: "j3-breadcrumbs", "aria-label": BREADCRUMBS.label, "data-j3-selectable": String(selectable.value),
      }, [h("ol", { class: "j3-breadcrumbs-list" }, entries)]);
    };
  },
});
</script>
