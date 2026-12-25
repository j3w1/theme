import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3SkipLink: the frozen v1.38 kit's skip link (layout.js J3SkipLink).

export interface J3SkipLinkProps {
  /** Where the link goes, usually the id of the main content: "#main". A refused destination renders plain text. */
  href?: string;
  /** The link text. */
  label?: string;
  selectable?: J3Selectable;
}

export interface J3SkipLinkEvents {
  click: [event: MouseEvent];
}

export const SKIP_LINK_HREF = "#main";
export const SKIP_LINK_LABEL = "Skip to content";

export const skipLinkDefaults = {
  href: SKIP_LINK_HREF,
  label: SKIP_LINK_LABEL,
  selectable: undefined,
} as const satisfies Partial<J3SkipLinkProps>;

export const skipLinkMetadata = {
  props: {
    href: { required: false, type: "string", default: skipLinkDefaults.href },
    label: { required: false, type: "string", default: skipLinkDefaults.label },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: { click: { payload: ["event: MouseEvent"] } },
  methods: {},
} satisfies ComponentMetadata<J3SkipLinkProps, Record<never, never>, J3SkipLinkEvents>;
