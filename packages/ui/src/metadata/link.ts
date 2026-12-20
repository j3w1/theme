import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Link: the frozen v1.38 kit's text link (layout.js J3Link, url.js linkAttrs). v1.38's to is a second name for
// href, not a router link, and download and icon are not ported here; see the component record.

export interface J3LinkProps {
  /**
   * The destination. http and https with a host, mailto, #anchor, ?query and relative paths are allowed; anything else
   * (javascript:, data:, a network path) renders the label as plain text. Absolute http and https open in a new tab.
   */
  href?: string;
  /** The link text, when the default slot is empty. */
  label?: string;
  /** Opens in a new tab with the ↗ mark even when the destination is not absolute http or https. */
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
  label: undefined,
  external: false,
  disabled: false,
  selectable: undefined,
} as const satisfies Partial<J3LinkProps>;

export const linkMetadata = {
  props: {
    href: { required: false, type: "string" },
    label: { required: false, type: "string" },
    external: { required: false, type: "boolean", default: linkDefaults.external },
    disabled: { required: false, type: "boolean", default: linkDefaults.disabled },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { default: { props: [] } },
  events: { click: { payload: ["event: MouseEvent"] } },
  methods: {},
} satisfies ComponentMetadata<J3LinkProps, J3LinkSlots, J3LinkEvents>;
