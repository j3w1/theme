import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Disclosure: reveal secondary details in a full-width row or a compact summary line,
// from the frozen v1.38 kit (layout.js J3Disclosure).

export type J3DisclosureVariant = "default" | "summary";

export interface J3DisclosureProps {
  /** Visible heading or summary text for the disclosure trigger button. */
  label?: string;
  /** Whether the disclosure body is expanded (v-model:open). */
  open?: boolean;
  /** Disables the trigger button at 38 % opacity with a not-allowed cursor. */
  disabled?: boolean;
  /** Full-width row disclosure ("default") or compact inline summary ("summary"). */
  variant?: J3DisclosureVariant;
  /** Leading prefix for the generated summary line when summaryItems is provided. */
  summaryPrefix?: string;
  /** Items previewed in the summary line and listed inside the expanded summary body. */
  summaryItems?: readonly string[];
  /** Number of items shown inline before "and N more" in the summary line. */
  previewCount?: number;
  selectable?: J3Selectable;
}

export interface J3DisclosureEvents {
  "update:open": [open: boolean];
}

export interface J3DisclosureSlots {
  summary?: () => unknown;
  default?: () => unknown;
}

export const disclosureDefaults = {
  label: undefined,
  open: false,
  disabled: false,
  variant: "default",
  summaryPrefix: "Included",
  summaryItems: undefined,
  previewCount: 3,
  selectable: undefined,
} as const satisfies Partial<J3DisclosureProps>;

export const disclosureMetadata = {
  props: {
    label: { required: false, type: "string" },
    open: { required: false, type: "boolean", default: disclosureDefaults.open },
    disabled: { required: false, type: "boolean", default: disclosureDefaults.disabled },
    variant: { required: false, type: '"default" | "summary"', default: disclosureDefaults.variant },
    summaryPrefix: { required: false, type: "string", default: disclosureDefaults.summaryPrefix },
    summaryItems: { required: false, type: "readonly string[]" },
    previewCount: { required: false, type: "number", default: disclosureDefaults.previewCount },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    summary: { props: [] },
    default: { props: [] },
  },
  events: {
    "update:open": { payload: ["open: boolean"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3DisclosureProps, J3DisclosureSlots, J3DisclosureEvents>;
