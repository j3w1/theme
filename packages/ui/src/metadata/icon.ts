import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

export interface J3IconProps {
  name: string;
  size?: number;
  brand?: boolean;
  selectable?: J3Selectable;
}

export const iconDefaults = {
  brand: false,
  selectable: undefined,
} as const satisfies Partial<J3IconProps>;

export const iconMetadata = {
  props: {
    name: { required: true, type: "string" },
    size: { required: false, type: "number" },
    brand: { required: false, type: "boolean", default: iconDefaults.brand },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3IconProps, {}, Record<never, never>>;
