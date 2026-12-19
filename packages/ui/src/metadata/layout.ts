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

export interface J3StackProps extends J3LayoutProps {}
export interface J3ClusterProps extends J3LayoutProps {}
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

export const clusterMetadata = {
  props: layoutProps,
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
