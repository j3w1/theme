import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

export type J3LayoutAlign = "start" | "center" | "end" | "stretch" | "baseline";
export type J3LayoutJustify = "start" | "center" | "end" | "space-between" | "space-around" | "space-evenly";

interface J3LayoutProps {
  gap?: number;
  align?: J3LayoutAlign;
  justify?: J3LayoutJustify;
  padding?: number;
  selectable?: J3Selectable;
}

// J3Stack (vertical 1D flex), J3Cluster (horizontal 1D flex) and J3Grid (2D CSS Grid).
// The original v1.38 mockup shared one layout() helper across all three. In @j3w1/ui:
// - wrap belongs to J3Cluster only (J3Stack is a vertical column; CSS Grid has no flex-wrap and wraps via min).
// - columns and min belong to J3Grid only (1D flex layouts do not take grid track definitions).

export interface J3StackProps extends J3LayoutProps {}
export interface J3ClusterProps extends J3LayoutProps {
  /** Wrap items onto additional rows when width runs out. On by default; set false for flex-wrap: nowrap. */
  wrap?: boolean;
}
export interface J3GridProps extends J3LayoutProps {
  columns?: number | string;
  min?: number;
}

interface J3LayoutSlots {
  default?(): unknown;
}

const alignType = '"start" | "center" | "end" | "stretch" | "baseline"';
const justifyType = '"start" | "center" | "end" | "space-between" | "space-around" | "space-evenly"';

const layoutProps = {
  gap: { required: false, type: "number" },
  align: { required: false, type: alignType },
  justify: { required: false, type: justifyType },
  padding: { required: false, type: "number" },
  selectable: { required: false, type: 'boolean | "all"' },
} as const;

const layoutParts = { slots: { default: { props: [] } }, events: {}, methods: {} } as const;

export const stackMetadata = {
  props: layoutProps,
  ...layoutParts,
} satisfies ComponentMetadata<J3StackProps, J3LayoutSlots, Record<never, never>>;

export const clusterDefaults = { wrap: true } as const satisfies Partial<J3ClusterProps>;

export const clusterMetadata = {
  props: {
    ...layoutProps,
    wrap: { required: false, type: "boolean", default: clusterDefaults.wrap },
  },
  ...layoutParts,
} satisfies ComponentMetadata<J3ClusterProps, J3LayoutSlots, Record<never, never>>;

export const gridDefaults = { columns: 2 } as const satisfies Partial<J3GridProps>;

export const gridMetadata = {
  props: {
    ...layoutProps,
    columns: { required: false, type: "number | string", default: gridDefaults.columns },
    min: { required: false, type: "number" },
  },
  ...layoutParts,
} satisfies ComponentMetadata<J3GridProps, J3LayoutSlots, Record<never, never>>;

/** Pixel lengths accept finite, non-negative numbers; anything else leaves the token default. */
export const layoutLength = (value: number | undefined) =>
  value !== undefined && Number.isFinite(value) && value >= 0 ? value + "px" : undefined;

export const layoutStyle = (props: J3LayoutProps) => ({
  gap: layoutLength(props.gap),
  padding: layoutLength(props.padding),
  alignItems: props.align,
  justifyContent: props.justify,
});
