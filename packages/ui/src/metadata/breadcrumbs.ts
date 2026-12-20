import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Breadcrumbs: the frozen v1.38 kit's trail (navigation.js J3Breadcrumbs).

/** One level of the trail. A string is a level with that label and no link. */
export type J3BreadcrumbItem = string | {
  /** The level's text; for a collapsed item, the collapse button's name (else "Show N hidden levels"). */
  label?: string;
  /** Where the level goes. Without one, or when the destination is refused, the level is plain text. */
  href?: string;
  /** The middle levels this item stands for: it renders as the collapse button instead of a level. */
  hidden?: readonly J3BreadcrumbItem[];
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
export const BREADCRUMBS = Object.freeze({
  /** The landmark's name. */
  label: "Breadcrumb",
  /** The J3Icon drawn between levels, and its size in pixels (v1.38 .j3-crumbs>svg). */
  separator: "right",
  separatorSize: 10,
  /** The collapse button's square, in pixels (v1.38 .j3-crumbs .crumb-more .btn.crumb-more-btn). */
  moreSize: 24,
});

/** v1.38's label for a level (parts.js label). */
export function breadcrumbLabel(item: J3BreadcrumbItem | undefined): string {
  if (item == null) return "";
  if (typeof item !== "object") return String(item);
  const named = item as { label?: unknown; title?: unknown; name?: unknown };
  return String(named.label ?? named.title ?? named.name ?? "");
}

/** The collapsed levels an item stands for, or undefined when it is an ordinary level. */
export function breadcrumbHidden(item: J3BreadcrumbItem | undefined): readonly J3BreadcrumbItem[] | undefined {
  return item && typeof item === "object" && Array.isArray(item.hidden) ? item.hidden : undefined;
}

const plural = new Intl.PluralRules("en");
const number = new Intl.NumberFormat("en");

/** The collapse button's name: the item's own label, else "Show 1 hidden level" or "Show N hidden levels". */
export function breadcrumbMoreLabel(item: J3BreadcrumbItem): string {
  const own = breadcrumbLabel(item);
  if (own) return own;
  const count = breadcrumbHidden(item)?.length ?? 0;
  return `Show ${number.format(count)} hidden ${plural.select(count) === "one" ? "level" : "levels"}`;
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
