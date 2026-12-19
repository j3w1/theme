import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

/** The heading levels v1.38 draws a page header title at: 1 (the page title) to 4. */
export type J3PageHeaderLevel = 1 | 2 | 3 | 4;

export interface J3PageProps {
  title?: string;
  description?: string;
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
  level?: J3PageHeaderLevel;
  selectable?: J3Selectable;
}

export interface J3PageHeaderSlots {
  default?(): unknown;
  actions?(): unknown;
  leading?(): unknown;
}

export const pageDefaults = { compact: false, selectable: undefined } as const satisfies Partial<J3PageProps>;
export const pageHeaderDefaults = { level: 1, selectable: undefined } as const satisfies Partial<J3PageHeaderProps>;

export const pageMetadata = {
  props: {
    title: { required: false, type: "string" },
    description: { required: false, type: "string" },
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
    level: { required: false, type: "1 | 2 | 3 | 4", default: pageHeaderDefaults.level },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { default: { props: [] }, actions: { props: [] }, leading: { props: [] } },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3PageHeaderProps, J3PageHeaderSlots, Record<never, never>>;

/** A level outside 1 to 4 (or not a whole number) falls back to the page title, 1. */
export const headingLevel = (level: unknown): J3PageHeaderLevel =>
  level === 1 || level === 2 || level === 3 || level === 4 ? level : pageHeaderDefaults.level;

/** v1.38's height: a finite, non-negative number is pixels; a non-empty string is a CSS length as given. */
export const pageHeight = (height: number | string | undefined) => {
  if (typeof height === "number") return Number.isFinite(height) && height >= 0 ? height + "px" : undefined;
  return typeof height === "string" && height.trim() ? height.trim() : undefined;
};
