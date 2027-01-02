import type { J3Selectable } from "../config";
import type { J3RouteLocation } from "../primitives/route-link";
import type { ComponentMetadata } from "./component";

// J3Link: the frozen v1.38 kit's text link (layout.js J3Link, url.js linkAttrs). to is a vue-router location through
// route-link.ts, as J3Breadcrumbs takes it; download is a plain attribute the component reads.
// icon is intentionally not ported here (#1149): spec/rules/actions.md (link.icons) places a leading J3Icon beside
// J3Link so the hairline underline stops at the text, keeping J3Link inline in prose and free of J3Icon's bundle weight.

export type { J3RouteLocation };

export type J3LinkVariant = "default" | "navigation";

export interface J3LinkProps {
  /**
   * The destination. http and https with a host, mailto, #anchor, ?query and relative paths are allowed; anything else
   * (javascript:, data:, a network path) renders the label as plain text. Absolute http and https open in a new tab.
   */
  href?: string;
  /**
   * A vue-router location, used when href is not given: with $router on the app the link's href is the resolved route
   * and a plain left click calls router.push(to); without a router a safe string is a plain link and an object renders
   * the label as plain text.
   */
  to?: J3RouteLocation;
  /** The link text, when the default slot is empty. */
  label?: string;
  /**
   * Visual role: "default" draws the prose hairline underline in link red; "navigation" draws a plain rose navigation
   * link without an underline, turning light when hovered, pressed or marked current with aria-current="page".
   */
  variant?: J3LinkVariant;
  /**
   * Opens in a new tab with the ↗ mark even when the destination is not absolute http or https. A link that downloads
   * (a download attribute on a relative or routed destination) stays on the page and ignores it.
   */
  external?: boolean;
  /** Keeps the link in place at 38 %, out of the tab order, not activatable, and announced as disabled. */
  disabled?: boolean;
  selectable?: J3Selectable;
}

export interface J3LinkSlots {
  default?(): unknown;
}

export interface J3LinkEvents {
  click: [event: MouseEvent];
}

export const linkDefaults = {
  href: undefined,
  to: undefined,
  label: undefined,
  variant: "default",
  external: false,
  disabled: false,
  selectable: undefined,
} as const satisfies Partial<J3LinkProps>;

export const linkMetadata = {
  props: {
    href: { required: false, type: "string" },
    to: { required: false, type: "J3RouteLocation" },
    label: { required: false, type: "string" },
    variant: { required: false, type: '"default" | "navigation"', default: linkDefaults.variant },
    external: { required: false, type: "boolean", default: linkDefaults.external },
    disabled: { required: false, type: "boolean", default: linkDefaults.disabled },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { default: { props: [] } },
  events: { click: { payload: ["event: MouseEvent"] } },
  methods: {},
} satisfies ComponentMetadata<J3LinkProps, J3LinkSlots, J3LinkEvents>;
