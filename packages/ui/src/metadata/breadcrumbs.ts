import type { J3Selectable } from "../config";
import type { J3RouteLocation } from "../primitives/route-link";
import type { ComponentMetadata } from "./component";

export type { J3RouteLocation };

// J3Breadcrumbs: the frozen v1.38 kit's trail (navigation.js J3Breadcrumbs). As in v1.38 the app
// names the levels to collapse; the trail does not choose them by its width.

/** One level of the trail. A string is a level with that label and no link. */
export type J3BreadcrumbItem = string | {
  /** The level's text. */
  label?: string;
  /** Where the level goes. Without one, or when the destination is refused, the level is plain text. Wins over to when both are given. */
  href?: string;
  /** A vue-router location: with $router on the app the level is a link whose plain left clicks call router.push(to); without a router a safe string is a plain link. */
  to?: J3RouteLocation;
  /** Levels to collapse, in path order: they become one "…" button with a menu of them. label then names the button; href and to are not used. The last item is the current page and ignores this. */
  hidden?: readonly (string | { label?: string; href?: string; to?: J3RouteLocation })[];
};

export interface J3BreadcrumbsProps {
  /** The trail, from the top level to the current page, which is the last item. */
  items: readonly J3BreadcrumbItem[];
  selectable?: J3Selectable;
}

export interface J3BreadcrumbsSlots {
  item?(props: { item: J3BreadcrumbItem }): unknown;
}

export interface J3BreadcrumbsEvents {
  select: [item: J3BreadcrumbItem];
}

/** Words and geometry from the frozen v1.38 J3Breadcrumbs and its stylesheet; none of these is a colour. */
export const BREADCRUMBS = /* @__PURE__ */ Object.freeze({
  /** The landmark's name. */
  label: "Breadcrumb",
  /** The J3Icon drawn between levels, and its size in pixels (v1.38 .j3-crumbs>svg). */
  separator: "right",
  separatorSize: 10,
  /** The "…" button's name when its item has no label. */
  more: (count: number) => `Show ${count} hidden ${count === 1 ? "level" : "levels"}`,
});

/** v1.38's label for a level (parts.js label). */
export function breadcrumbLabel(item: J3BreadcrumbItem | undefined): string {
  if (item == null) return "";
  if (typeof item !== "object") return String(item);
  const named = item as { label?: unknown; title?: unknown; name?: unknown };
  return String(named.label ?? named.title ?? named.name ?? "");
}

/** The levels an item collapses, or undefined for an ordinary level. */
export function breadcrumbHidden(item: J3BreadcrumbItem): readonly J3BreadcrumbItem[] | undefined {
  return item != null && typeof item === "object" && Array.isArray(item.hidden) ? item.hidden : undefined;
}

export const breadcrumbsDefaults = {
  selectable: undefined,
} as const satisfies Partial<J3BreadcrumbsProps>;

export const breadcrumbsMetadata = {
  props: {
    items: { required: true, type: "readonly J3BreadcrumbItem[]" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { item: { props: ["scope: { item: J3BreadcrumbItem }"] } },
  events: { select: { payload: ["item: J3BreadcrumbItem"] } },
  methods: {},
} satisfies ComponentMetadata<J3BreadcrumbsProps, J3BreadcrumbsSlots, J3BreadcrumbsEvents>;
