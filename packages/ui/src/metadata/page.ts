import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

/**
 * The heading levels a page header title takes: 1 (the page title) to 6, as a number or its numeric string. v1.38
 * renders h1 to h6 and styles levels 1 to 4; levels 5 and 6 keep the browser's heading look and inherit the rest.
 */
export type J3PageHeaderLevel = 1 | 2 | 3 | 4 | 5 | 6 | "1" | "2" | "3" | "4" | "5" | "6";

export interface J3PageProps {
  title?: string;
  description?: string;
  count?: string | number;
  compact?: boolean;
  height?: number | string;
  selectable?: J3Selectable;
}

export interface J3PageSlots {
  default?(): unknown;
  header?(): unknown;
  actions?(): unknown;
  footer?(): unknown;
}

export interface J3PageHeaderProps {
  title?: string;
  description?: string;
  count?: string | number;
  level?: J3PageHeaderLevel;
  selectable?: J3Selectable;
}

export interface J3PageHeaderSlots {
  default?(): unknown;
  actions?(): unknown;
  leading?(): unknown;
}

export const pageDefaults = { count: undefined, compact: false, selectable: undefined } as const satisfies Partial<J3PageProps>;
export const pageHeaderDefaults = { count: undefined, level: 1, selectable: undefined } as const satisfies Partial<J3PageHeaderProps>;

export const pageMetadata = {
  props: {
    title: { required: false, type: "string" },
    description: { required: false, type: "string" },
    count: { required: false, type: "string | number" },
    compact: { required: false, type: "boolean", default: pageDefaults.compact },
    height: { required: false, type: "number | string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { default: { props: [] }, header: { props: [] }, actions: { props: [] }, footer: { props: [] } },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3PageProps, J3PageSlots, Record<never, never>>;

export const pageHeaderMetadata = {
  props: {
    title: { required: false, type: "string" },
    description: { required: false, type: "string" },
    count: { required: false, type: "string | number" },
    level: { required: false, type: '1 | 2 | 3 | 4 | 5 | 6 | "1" | "2" | "3" | "4" | "5" | "6"', default: pageHeaderDefaults.level },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { default: { props: [] }, actions: { props: [] }, leading: { props: [] } },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3PageHeaderProps, J3PageHeaderSlots, Record<never, never>>;

const LEVELS = [1, 2, 3, 4, 5, 6] as const;

/**
 * The heading level as v1.38 renders it ("h" + level): 1 to 6, from the number or its exact numeric string "1" to
 * "6". Anything else (0, 7, 2.5, "02", " 2") falls back to the page title, 1, where v1.38 would draw no valid heading.
 */
export const headingLevel = (level: unknown): (typeof LEVELS)[number] =>
  LEVELS.find(value => level === value || level === String(value)) ?? pageHeaderDefaults.level;

/**
 * v1.38's height (p.height ? …): unset, 0 and an empty string draw no scroll area; a finite, positive number is
 * pixels; a non-empty string is a CSS length as given.
 */
export const pageHeight = (height: number | string | undefined) => {
  if (typeof height === "number") return Number.isFinite(height) && height > 0 ? height + "px" : undefined;
  return typeof height === "string" && height.trim() ? height.trim() : undefined;
};

/** Whether a header count renders a J3Badge: 0 and non-empty strings render; undefined, null and "" draw none. */
export const hasPageCount = (count: string | number | null | undefined): count is string | number =>
  count !== undefined && count !== null && count !== "";
